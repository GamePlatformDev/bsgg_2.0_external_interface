import {
  IncomingMessage,
  IncomingRpcMessage,
  RabbitmqComponent,
  RpcMessagePayload,
} from '@bsgg/components/common/rabbitmq';
import { PittbossInterface } from '@bsgg/components/pittboss/pittboss.interface';
import {
  CashOutCallbackBody,
  RequestBankOptions,
  RequestCashout,
  RequestCashoutStatus,
  RequestDeposit,
  RequestDepositStatus,
  TransactionCallbackBody,
} from '@bsgg/components/pittboss/pittboss.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';

import {
  PITTBOSS_REQUEST,
  PITTBOSS_REQUEST_WORKER,
  PITTBOSS_RESPONSE_INTERNAL,
  PittBossRpcCommands,
} from './pittboss.constants';

export class PittbossComponent implements PittbossInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private readonly apiKey: string;
  private readonly secretKey: string;
  private readonly payinCallbackUrl: string;
  private readonly payoutCallbackUrl: string;
  private commandHandlers = {
    [PittBossRpcCommands.RequestCashout]: this.requestCashout,
    [PittBossRpcCommands.GetCashoutStatus]: this.getCashoutStatus,
    [PittBossRpcCommands.RequestDeposit]: this.requestDeposit,
    [PittBossRpcCommands.GetDepositStatus]: this.getDepositStatus,
    [PittBossRpcCommands.GetMerchantBalance]: this.getMerchantBalance,
    [PittBossRpcCommands.GetBankOptions]: this.getBankOptions,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('pittboss');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('pittboss.apiKey');
    this.secretKey = config.get('pittboss.secretKey');
    this.payinCallbackUrl = config.get('pittboss.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('pittboss.payoutCallbackUrl');
    this.apiClient = axios.create({
      baseURL: config.get('pittboss.baseURL'),
    });
    this.logger.info(`base url: ${config.get('pittboss.baseURL')}`);

    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        const currentTimeInSeconds = Math.floor(Date.now() / 1000);
        const stringToHash = `#${currentTimeInSeconds}@${this.secretKey}#`;
        const hash = crypto.createHash('md5').update(stringToHash).digest('hex');

        config.headers['Content-Type'] = 'application/json';
        config.headers['Accept'] = 'application/json';
        config.headers['api-key'] = this.apiKey;
        config.headers['Authorization'] = hash;
        config.headers['time'] = currentTimeInSeconds;

        this.logger.info(JSON.stringify(config.headers));
      }

      return config;
    });

    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    });
  }

  async init() {
    await this.rabbitmq.setup(PITTBOSS_REQUEST);
    await this.rabbitmq.setup(PITTBOSS_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(PITTBOSS_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Pitboss]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(PITTBOSS_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;
      this.logger.info(this.logMessage(cmd, id, JSON.stringify(payload)));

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
    try {
      const cashoutObject = {
        ...cashoutData,
        callback_url: this.payoutCallbackUrl,
      };
      const response = await this.apiClient.post('/v1/payouts', cashoutObject);
      this.logger.info(JSON.stringify(response.data));

      // Check for specific error message in response
      if (response.data && response.data.errorMsg === 'Internal Error') {
        // Consider throwing a more specific error or handling it here
        throw new Error('Failed to process cashout due to an internal error');
      }

      return response.data;
    } catch (e) {
      this.logger.error(JSON.stringify(e));
      this.logger.error((e as Error).message);
    }
  }

  public async getCashoutStatus(cashoutStatusData: RequestCashoutStatus): Promise<unknown> {
    const response = await this.apiClient.post(`/v1/payout-status`, cashoutStatusData);
    return response.data;
  }
  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      const walletPaymentMethodMappings = {
        Gcash: { method: 'WALLET', type: 'Gcash' },
        Paymaya: { method: 'WALLET', type: 'Paymaya' },
      };

      const requestData = {
        ...depositData,
        currency: depositData.currencyCode,
        callbackUrl: this.payinCallbackUrl,
        ...(depositData.paymentMethod in walletPaymentMethodMappings
          ? {
              paymentMethod: walletPaymentMethodMappings[depositData.paymentMethod].method,
              paymentMethodType: walletPaymentMethodMappings[depositData.paymentMethod].type,
            }
          : {}),
      };

      const response = await this.apiClient.post('/v1/direct-payments', requestData);

      this.logger.info(JSON.stringify(response.data));

      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  public async getBankOptions(bankOptionData: RequestBankOptions): Promise<unknown> {
    try {
      const payload = {
        ...bankOptionData,
        currency: bankOptionData.currencyCode,
      };
      const response = await this.apiClient.post('/v1/direct-payments/bank-options', payload);
      this.logger.info(JSON.stringify(response.data));
      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  public async getDepositStatus(depositStatusData: RequestDepositStatus): Promise<unknown> {
    const response = await this.apiClient.post(`/v1/transaction-status`, depositStatusData);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/v1/balances');
    return response.data;
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody) {
    this.logger.info(JSON.stringify(data));
    this.logger.info(
      `${PittBossRpcCommands.CashOutCallBackHandler} ${JSON.stringify(
        PITTBOSS_REQUEST,
      )} ${JSON.stringify(PITTBOSS_RESPONSE_INTERNAL.queue)}`,
    );

    return await this.rabbitmq.rpc(
      PITTBOSS_REQUEST_WORKER,
      {
        cmd: PittBossRpcCommands.CashOutCallBackHandler,
        data: {
          ...data,
        },
      },
      PITTBOSS_RESPONSE_INTERNAL.queue,
    );
  }

  public async callBackHandler(data: TransactionCallbackBody) {
    return await this.rabbitmq.rpc(
      PITTBOSS_REQUEST_WORKER,
      {
        cmd: PittBossRpcCommands.CallBackHandler,
        data: {
          ...data,
        },
      },
      PITTBOSS_RESPONSE_INTERNAL.queue,
    );
  }
}
