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
import axios, { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

export class PaycosComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('paycos');
    this.payinCallbackUrl = config.get('paycos.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('paycos.payoutCallbackUrl');
    this.apiClient = axios.create({
      baseURL: config.get('paycos.baseURL'),
    });
    this.logger.info(`base url: ${config.get('paycos.baseURL')}`);
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    const currency = requestConfig.data.currency;
    const token = this.getToken(currency);

    requestConfig.headers['Content-Type'] = 'application/json';
    requestConfig.headers['Accept'] = 'application/json';
    requestConfig.headers['Authorization'] = `Bearer ${token}`;

    this.logger.info(JSON.stringify(requestConfig.headers));

    return requestConfig;
  }

  private getToken(currency: string): string {
    const tokenConfigs = {
      PHP: config.get('paycos.phpToken'),
      INR: config.get('paycos.inrToken'),
      CLP: config.get('paycos.clpToken'),
      default: config.get('paycos.token'),
    };

    return tokenConfigs[currency] || tokenConfigs['default'];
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
        amount: depositData.amount * 100,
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
        product: 'Payment',
        amount: Math.floor(cashoutData.amount * 100),
        callback_url: this.payoutCallbackUrl,
        return_url: 'https://betswap.gg',
        redirect_fail_url: 'https://betswap.gg',
        redirect_success_url: 'https://betswap.gg',
        locale: 'en',
      };

      this.logger.info(`Payout request ${JSON.stringify(cashoutObject)}`);

      const payoutResponse = await this.apiClient.post('api/v1/init/payout', cashoutObject);
      if (payoutResponse.data.success && payoutResponse.data.host_to_host_url.pix) {
        this.logger.info(`Paycos payout response ${JSON.stringify(payoutResponse.data)}`);
        const data = JSON.stringify({});
        await this.sendHostToHostRequest(payoutResponse.data.host_to_host_url.pix, data);
      }

      if (payoutResponse.data.success && payoutResponse.data.host_to_host_url.gcash) {
        this.logger.info(`Paycos payout response ${JSON.stringify(payoutResponse.data)}`);
        const data = JSON.stringify({});
        await this.sendHostToHostRequest(payoutResponse.data.host_to_host_url.gcash, data);
      }

      if (payoutResponse.data.success && payoutResponse.data.host_to_host_url.o_pay) {
        this.logger.info(`Paycos payout response ${JSON.stringify(payoutResponse.data)}`);
        const data = JSON.stringify({});
        await this.sendHostToHostRequest(payoutResponse.data.host_to_host_url.o_pay, data);
      }
      this.logger.info(`Payout request ${JSON.stringify(payoutResponse.data)}`);

      return payoutResponse.data;
    } catch (error) {
      this.logger.error((error as Error).message);
      throw error;
    }
  }

  private async sendHostToHostRequest(pixUrl: string, pixData: string): Promise<AxiosResponse> {
    try {
      return await axios.post(pixUrl, pixData, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } catch (error) {
      this.logger.error((error as Error).message);
      throw error;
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
