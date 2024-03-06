import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  KIBERPAY_REQUEST_WORKER,
  KIBERPAY_RESPONSE_INTERNAL,
} from '@bsgg/components/kiberpay/kiberpay.constants';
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

export class KiberpayComponent implements KiberpayInterface {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private apiClient: AxiosInstance;
  private authKey: string;
  private accessToken: string;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;

  constructor(rpc: RpcComponent) {
    this.rpc = rpc;
    this.logger = new Logger('kiberbay');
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
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.RequestKiberpayDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.RequestKiberpayCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );

    this.rpc.registerHandler(RpcCommand.GetKiberpayDepositStatus, (data) =>
      this.getDepositStatus(data as RequestDepositStatus),
    );

    this.rpc.registerHandler(RpcCommand.GetKiberpayCashoutStatus, (data) =>
      this.getCashoutStatus(data as RequestCashoutStatus),
    );

    this.rpc.registerHandler(RpcCommand.GetKiberpayMerchantBalance, () =>
      this.getMerchantBalance(),
    );
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      const requestData = {
        ...depositData,
        callback_url: this.payinCallbackUrl,
      };

      this.logger.info(JSON.stringify(depositData));

      const response = await this.apiClient.post('/api/v1/inrequest', requestData);

      this.logger.info(JSON.stringify(response.data));

      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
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

  public async getDepositStatus(depositStatusData: RequestDepositStatus): Promise<unknown> {
    const response = await this.apiClient.post(`/v1/inreg_status`, depositStatusData);
    return response.data;
  }

  public async getCashoutStatus(cashoutStatusData: RequestCashoutStatus): Promise<unknown> {
    const response = await this.apiClient.post(`/v1/payout-status`, cashoutStatusData);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/v1/balance');
    return response.data;
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    await this.rpc.publish(
      KIBERPAY_REQUEST_WORKER,
      {
        cmd: RpcCommand.KiberpayCallBackHandler,
        data: {
          ...callbackData,
        },
      },
      KIBERPAY_RESPONSE_INTERNAL.queue,
    );
  }

  public async cashOutCallBackHandler(callbackData: CashOutCallbackBody): Promise<void> {
    await this.rpc.publish(
      KIBERPAY_REQUEST_WORKER,
      {
        cmd: RpcCommand.KiberpayCashoutCallBackHandler,
        data: {
          ...callbackData,
        },
      },
      KIBERPAY_RESPONSE_INTERNAL.queue,
    );
  }
}
