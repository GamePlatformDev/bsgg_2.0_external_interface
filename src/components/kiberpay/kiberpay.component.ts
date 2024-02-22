import {
  IncomingMessage,
  IncomingRpcMessage,
  RabbitmqComponent,
  RpcMessagePayload,
} from '@bsgg/components/common/rabbitmq';
import { KiberpayInterface } from '@bsgg/components/kiberpay/kiberpay.interface';
import {
  CallbackBody,
  CashOutCallbackBody,
  RequestCashout,
  RequestCashoutStatus,
  RequestDeposit,
  RequestDepositStatus,
} from '@bsgg/components/kiberpay/kiberpay.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

import {
  KIBERPAY_REQUEST,
  KIBERPAY_REQUEST_WORKER,
  KIBERPAY_RESPONSE_INTERNAL,
  KiberpayRpcCommands,
} from './kiberpay.constants';

export class KiberpayComponent implements KiberpayInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private authKey: string;
  private accessToken: string;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;
  private commandHandlers = {
    [KiberpayRpcCommands.RequestCashout]: this.requestCashout,
    [KiberpayRpcCommands.GetCashoutStatus]: this.getCashoutStatus,
    [KiberpayRpcCommands.RequestDeposit]: this.requestDeposit,
    [KiberpayRpcCommands.GetDepositStatus]: this.getDepositStatus,
    [KiberpayRpcCommands.GetMerchantBalance]: this.getMerchantBalance,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('kiberbay');
    this.rabbitmq = rabbitmq;
    this.authKey = config.get('kiberpay.authKey');
    this.accessToken = config.get('kiberpay.accessToken');
    this.payinCallbackUrl = config.get('kiberpay.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('kiberpay.payoutCallbackUrl');
    this.apiClient = axios.create({
      baseURL: config.get('kiberpay.baseURL'),
    });
    this.logger.info(`base url: ${config.get('kiberpay.baseURL')}`);

    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        config.headers['Content-Type'] = 'application/json';
        config.headers['Accept'] = 'application/json';
        config.headers['Authorization'] = `AccessToken ${this.accessToken}`;
        config.headers['X-User-Authorization'] = `Basic ${this.authKey}`;

        this.logger.info(JSON.stringify(config.headers));
      }

      return config;
    });

    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    });
  }

  async init() {
    await this.rabbitmq.setup(KIBERPAY_REQUEST);
    await this.rabbitmq.setup(KIBERPAY_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(KIBERPAY_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Kiberpay]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(KIBERPAY_REQUEST, async (message: IncomingMessage) => {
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
      const response = await this.apiClient.post('/api/v2/withdrawal', cashoutObject);
      this.logger.info(JSON.stringify(response.data));

      if (response.data && response.data.errorMsg === 'Internal Error') {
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
      const requestData = {
        ...depositData,
        callback_url: this.payinCallbackUrl,
      };

      const response = await this.apiClient.post('/api/v1/inrequest', requestData);

      this.logger.info(JSON.stringify(response.data));

      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  public async getDepositStatus(depositStatusData: RequestDepositStatus): Promise<unknown> {
    const response = await this.apiClient.post(`/v1/inreg_status`, depositStatusData);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/v1/balance');
    return response.data;
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody) {
    this.logger.info(JSON.stringify(data));
    this.logger.info(
      `${KiberpayRpcCommands.CashOutCallBackHandler} ${JSON.stringify(
        KIBERPAY_REQUEST,
      )} ${JSON.stringify(KIBERPAY_RESPONSE_INTERNAL.queue)}`,
    );

    return await this.rabbitmq.rpc(
      KIBERPAY_REQUEST_WORKER,
      {
        cmd: KiberpayRpcCommands.CashOutCallBackHandler,
        data: {
          ...data,
        },
      },
      KIBERPAY_RESPONSE_INTERNAL.queue,
    );
  }

  public async callBackHandler(data: CallbackBody) {
    return await this.rabbitmq.rpc(
      KIBERPAY_REQUEST_WORKER,
      {
        cmd: KiberpayRpcCommands.CallBackHandler,
        data: {
          ...data,
        },
      },
      KIBERPAY_RESPONSE_INTERNAL.queue,
    );
  }
}
