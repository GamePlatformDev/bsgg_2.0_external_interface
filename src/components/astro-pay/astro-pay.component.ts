import { AstroPayInterface } from '@bsgg/components/astro-pay/astro-pay.interface';
import {
  CashOutCallbackBody,
  ReportingAPI,
  RequestCashoutV1,
  RequestCashoutV2,
  RequestDeposit,
  TransactionCallbackBody,
} from '@bsgg/components/astro-pay/astro-pay.types';
import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';

import {
  ASTRO_PAY_REQUEST,
  ASTRO_PAY_REQUEST_WORKER,
  ASTRO_PAY_RESPONSE_INTERNAL,
  AstroPayRpcCommands,
} from './astro-pay.constants';

export class AstroPayComponent implements AstroPayInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private secretKey: string;

  private commandHandlers = {
    [AstroPayRpcCommands.RequestDeposit]: this.requestDeposit,
    [AstroPayRpcCommands.RequestCashoutV1]: this.requestCashoutV1,
    [AstroPayRpcCommands.RequestCashoutV2]: this.requestCashoutV2,
    [AstroPayRpcCommands.GetDepositStatus]: this.getDepositStatus,
    [AstroPayRpcCommands.GetCashoutV1Status]: this.getCashoutV1Status,
    [AstroPayRpcCommands.GetCashoutV2Status]: this.getCashoutV2Status,
    [AstroPayRpcCommands.GetMerchantBalance]: this.getMerchantBalance,
    [AstroPayRpcCommands.GetTransactionDetails]: this.getTransactionDetails,
    [AstroPayRpcCommands.ValidateBankAccount]: this.validateBankAccount,
    [AstroPayRpcCommands.GenerateReport]: this.generateReport,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('AstroPay');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('astroPay.apiKey');
    this.secretKey = config.get('astroPay.secretKey');

    this.apiClient = axios.create({
      baseURL: config.get('astroPay.baseURL'),
    });

    // Add a request interceptor
    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        // Add the calculated value as a header
        config.headers['Signature'] = crypto
          .createHmac('sha256', this.secretKey)
          .update(JSON.stringify(config.data))
          .digest('hex');
        // Add the API-KEY as a header
        config.headers['Merchant-Gateway-Api-Key'] = this.apiKey;
      }

      return config;
    });
    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    });
  }

  async init() {
    await this.rabbitmq.setup(ASTRO_PAY_REQUEST);
    await this.rabbitmq.setup(ASTRO_PAY_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(ASTRO_PAY_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Astropay]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(ASTRO_PAY_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;

      if (!replyTo) {
        this.logger.warn(this.logMessage(cmd, id, 'with no replyTo skipped'));
        return;
      }

      this.logger.info(this.logMessage(cmd, id, 'Incoming rpc call'));

      let data: unknown | Error;
      try {
        data = await this.handleMessage(payload);
        this.logger.debug(this.logMessage(cmd, id, 'handled'));
      } catch (error) {
        console.log(error);
        this.logger.info(`Message handle error: ${(error as Error).message}`);
        data = { error: (error as Error).message };
      }

      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(this.logMessage(cmd, id, `published to ${replyTo}`));
    });

    this.logger.info('RPC server is up and running');
  }

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown | Error> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(payload.data);
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    this.logger.info(depositData.merchant_deposit_id);
    this.logger.info(depositData.amount);
    this.logger.info(depositData.visual_info);
    this.logger.info(depositData.currency);
    this.logger.info(depositData.country);
    this.logger.info(depositData.product.mcc);
    this.logger.info(depositData.product.merchant_code);
    try {
      const response = await this.apiClient.post('/merchant/v1/deposit/init', depositData);
      return response.data;
    } catch (e) {
      this.logger.info(e);
      throw new Error((e as Error).message);
    }
  }

  public async requestCashoutV1(cashoutData: RequestCashoutV1): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v1/cashout', cashoutData);
    return response.data;
  }

  public async requestCashoutV2(cashoutData: RequestCashoutV2): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v2/cashout/init', cashoutData);
    return response.data;
  }

  public async getDepositStatus(depositId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v1/deposit/${depositId}/status`);
    return response.data;
  }

  public async getCashoutV1Status(cashoutId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v1/cashout/${cashoutId}/status`);
    return response.data;
  }

  public async getCashoutV2Status(cashoutId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v2/cashout/${cashoutId}/status`);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/merchant/v1/balance');
    return response.data;
  }

  public async getTransactionDetails(transactionId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v1/transaction/${transactionId}/details`);
    return response.data;
  }

  public async validateBankAccount(bankAccountData: unknown): Promise<unknown> {
    const response = await this.apiClient.post(
      '/merchant/v1/bank_account/validate',
      bankAccountData,
    );
    return response.data;
  }

  public async generateReport(reportData: ReportingAPI): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v1/report', reportData);
    return response.data;
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody) {
    console.log(data);
    return await this.rabbitmq.rpc(
      ASTRO_PAY_REQUEST_WORKER,
      {
        cmd: AstroPayRpcCommands.CashOutCallBackHandler,
        data: {
          ...data,
        },
      },
      ASTRO_PAY_RESPONSE_INTERNAL.queue,
    );
  }

  public async callBackHandler(data: TransactionCallbackBody) {
    console.log(data);
    return await this.rabbitmq.rpc(
      ASTRO_PAY_REQUEST_WORKER,
      {
        cmd: AstroPayRpcCommands.CallBackHandler,
        data: {
          ...data,
        },
      },
      ASTRO_PAY_RESPONSE_INTERNAL.queue,
    );
  }
}
