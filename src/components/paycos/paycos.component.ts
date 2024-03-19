import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  CallbackBody,
  CashOutCallbackBody,
  RequestCashout,
  RequestDeposit,
} from '@bsgg/components/paycos/paycos.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export class PaycosComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private token: string;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('paycos');
    this.token = config.get('paycos.token');
    this.payinCallbackUrl = config.get('paycos.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('paycos.payoutCallbackUrl');
    this.apiClient = axios.create({
      baseURL: config.get('paycos.baseURL'),
    });
    this.logger.info(`base url: ${config.get('paycos.baseURL')}`);

    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        config.headers['Content-Type'] = 'application/json';
        config.headers['Accept'] = 'application/json';
        config.headers['Authorization'] = `Bearer ${this.token}`;

        this.logger.info(JSON.stringify(config.headers));
      }

      return config;
    });
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.RequestPaycosDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.RequestPaycosCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );

    this.rpc.registerHandler(RpcCommand.GetPaycosTransactionStatus, (paymentToken) =>
      this.getTransactionStatus(paymentToken as string),
    );

    this.rpc.registerHandler(RpcCommand.GetPaycosMerchantBalance, () => this.getMerchantBalance());
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      const requestData = {
        ...depositData,
        callback_url: this.payinCallbackUrl,
      };

      this.logger.info(JSON.stringify(depositData));

      const response = await this.apiClient.post('/api/v1/init/pay', requestData);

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
      const response = await this.apiClient.post('api/v1/init/payout', cashoutObject);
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

  public async getTransactionStatus(paymentToken: string): Promise<unknown> {
    const response = await this.apiClient.get(`/api/v2/merchant/payment/${paymentToken}`);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/api/v1/balance');
    return response.data;
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processPaycosDeposit<unknown>(callbackData);
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody): Promise<void> {
    await this.betswap.processPaycosWithdrawal<unknown>(data);
  }
}
