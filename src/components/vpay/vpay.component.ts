import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  CallbackBody,
  CashOutCallbackBody,
  RequestCashout,
  RequestDeposit,
} from '@bsgg/components/vpay/vpay.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import * as console from 'console';

export class VpayComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private token: string;
  private merchantKey: string;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('vpay');
    this.token = config.get('vpay.token');
    this.merchantKey = config.get('vpay.merchantKey');
    this.payinCallbackUrl = config.get('vpay.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('vpay.payoutCallbackUrl');
    this.apiClient = axios.create({
      baseURL: config.get('vpay.baseURL'),
    });
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    requestConfig.headers['Content-Type'] = 'application/json';
    requestConfig.headers['Accept'] = 'application/json';
    requestConfig.headers['Token'] = this.token;

    this.logger.info(JSON.stringify(requestConfig.headers));

    return requestConfig;
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.RequestVpayDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.RequestVpayCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );

  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      const requestData = {
        ...depositData,
        merchent_id: this.merchantKey,
        webhook_url: this.payinCallbackUrl,
      };

      console.log(`Request Desposit Data: ${JSON.stringify(requestData)}`);
      const response = await this.apiClient.post('/VampayLiveApi/Intent', requestData);

      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }


  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    try {
      const cashoutObject = {
        ...cashoutData,
        merchent_id: this.merchantKey,
        webhook_url: this.payoutCallbackUrl,
      };

      this.logger.info(`Payout request ${JSON.stringify(cashoutObject)}`);

      const payoutResponse = await this.apiClient.post(
        '/VampayLiveApiPayout/PayoutVampay',
        cashoutObject,
      );
      return payoutResponse.data;
    } catch (error) {
      this.logger.error((error as Error).message);
      throw error;
    }
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processVpayDeposit<unknown>(callbackData);
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody): Promise<void> {
    await this.betswap.processVpayWithdrawal<unknown>(data);
  }
}
