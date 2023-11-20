import { PayazaInterface } from '@bsgg/components/payaza/payaza.interface';
import {
  CashOutCallbackBody, DepositStatus,
  ReportingAPI,
  RequestDeposit,
  TransactionCallbackBody,
} from '@bsgg/components/payaza/payaza.types';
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
  PAYAZA_REQUEST,
  PAYAZA_REQUEST_WORKER,
  PAYAZA_RESPONSE_INTERNAL,
  PayazaRpcCommands,
} from './payaza.constants';
import {RequestCashout} from "@bsgg/components/payaza/payaza.types";

export class PayazaComponent implements PayazaInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private tenantID: string
  private secretKey: string;

  private commandHandlers = {
    [PayazaRpcCommands.RequestCashout]:        this.requestCashout,
    [PayazaRpcCommands.GetCashoutStatus]:      this.getCashoutStatus,
    [PayazaRpcCommands.RequestDeposit]:        this.requestDeposit,
    [PayazaRpcCommands.GetDepositStatus]:      this.getDepositStatus,
    [PayazaRpcCommands.GetMerchantBalance]:    this.getMerchantBalance,
    [PayazaRpcCommands.GetTransactionDetails]: this.getTransactionDetails,
    [PayazaRpcCommands.GenerateReport]:        this.generateReport,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('payaza');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('payaza.testApiKey');
    this.tenantID = config.get('payaza.tenantID')

    this.apiClient = axios.create({
      baseURL: config.get('payaza.baseURL'),
    });

    // Add a request interceptor
    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {

        config.headers['Authorization'] = this.apiKey;
        config.headers['x-TenantID'] = this.tenantID
      }

      return config;
    });
    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    });
  }

  async init() {
    await this.rabbitmq.setup(PAYAZA_REQUEST);
    await this.rabbitmq.setup(PAYAZA_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(PAYAZA_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Payaza]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(PAYAZA_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;

      if (!replyTo) {
        this.logger.warn(this.logMessage(cmd, id, 'with no replyTo skipped'));
        return;
      }

      this.logger.info(this.logMessage(cmd, id, 'Incoming rpc call'));

      let data: unknown;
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

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(payload.data);
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }

  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    const response = await this.apiClient.post('/live/payout-receptor/payout', cashoutData);
    return response.data;
  }

  public async getCashoutStatus(cashoutId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/live/payazaaccount/api/v1/mainaccounts/merchant/transaction/${cashoutId}`);
    return response.data;
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {

    const { service_payload } = depositData;
    const { first_name, last_name, email_address, phone_number, amount,
      transaction_reference, currency, description, card, callback_url } = service_payload;

    const loggableProperties = [
      first_name, last_name, email_address, phone_number, amount,
      transaction_reference, currency, description, card, callback_url
    ];

    loggableProperties.forEach(prop => this.logger.info(prop));

    try {

      const response = await this.apiClient.post(`/card_charge/`, depositData);
      return response.data;
    } catch (e) {
      this.logger.info(e);
      throw new Error((e as Error).message);
    }
  }


  public async getDepositStatus(depositStatusData: DepositStatus): Promise<unknown> {
    const response = await this.apiClient.post(`/card_charge/transaction_status`, depositStatusData);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/live/payaza-account/api/v1/mainaccounts/merchant/enquiry/main');
    return response.data;
  }

  public async getTransactionDetails(transactionId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v1/transaction/${transactionId}/details`);
    return response.data;
  }


  public async generateReport(reportData: ReportingAPI): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v1/report', reportData);
    return response.data;
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody) {
    console.log(data);
    return await this.rabbitmq.rpc(
      PAYAZA_REQUEST,
      {
        cmd: PayazaRpcCommands.CashOutCallBackHandler,
        data: {
          ...data,
        },
      },
      PAYAZA_RESPONSE_INTERNAL.queue,
    );
  }

  public async callBackHandler(data: TransactionCallbackBody) {
    console.log(data);
    return await this.rabbitmq.rpc(
      PAYAZA_REQUEST_WORKER,
      {
        cmd: PayazaRpcCommands.CallBackHandler,
        data: {
          ...data,
        },
      },
      PAYAZA_RESPONSE_INTERNAL.queue,
    );
  }
}
