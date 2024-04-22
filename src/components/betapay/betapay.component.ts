import { CallbackBody, RequestDeposit } from '@bsgg/components/betapay/betapay.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export class BetapayComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private token: string;
  private merchantId: string;
  private terminalId: string;
  private externalIntrfaceBaseUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('betapay');
    this.apiClient = axios.create({
      baseURL: config.get('betapay.baseURL'),
    });
    this.logger.info(`base url: ${config.get('betapay.baseURL')}`);
    this.token = config.get('betapay.token');
    this.merchantId = config.get('betapay.merchantId');
    this.terminalId = config.get('betapay.terminalId');
    this.externalIntrfaceBaseUrl = config.get('app.baseUrl');
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    const token = this.token;

    requestConfig.headers['Content-Type'] = 'application/json';
    requestConfig.headers['Accept'] = 'application/json';
    requestConfig.headers['token'] = token;

    const filteredHeaders = { ...requestConfig.headers };
    delete filteredHeaders['token'];
    this.logger.info(JSON.stringify(filteredHeaders));

    return requestConfig;
  }
  async init() {
    this.rpc.registerHandler(RpcCommand.RequestBetapayDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.GetBetapayTransactionStatus, (transactions_id) =>
      this.getTransactionStatus(transactions_id as number[]),
    );

    this.rpc.registerHandler(RpcCommand.GetBetapayMerchantBalance, () => this.getMerchantBalance());
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      const requestData = {
        ...depositData,
        merchant_id: this.merchantId,
        terminal_id: this.terminalId,
        callback_url: `${this.externalIntrfaceBaseUrl}/betapay/callback`,
      };

      this.logger.info(JSON.stringify(requestData));

      const response = await this.apiClient.post('/api/v3/openbanking-payment', requestData);

      this.logger.info(JSON.stringify(response.data));

      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  public async getTransactionStatus(transactions_id: number[]): Promise<unknown> {
    const response = await this.apiClient.post(`/api/v3/get-status-transaction/`, {
      transactions_id,
    });
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/api/v3/get-balance');
    return response.data;
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processBetaPayDeposit<unknown>(callbackData);
  }
}
