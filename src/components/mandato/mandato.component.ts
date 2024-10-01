import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  CallbackBody,
  LoginResponse,
  RequestDeposit,
} from '@bsgg/components/mandato/mandato.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export class MandatoComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private readonly payinCallbackUrl: string;
  private readonly defaultReturnUrl: string = 'https://betswap.gg';
  private readonly loginEndpoint: string = '/gateway/v1/login.php?scope=trx';
  private readonly transactionEndpoint: string = '/gateway/v1/trxrequest.php';

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('mandato');
    this.payinCallbackUrl = config.get('mandato.payinCallbackUrl');

    this.apiClient = this.createApiClient();
    this.logger.info(
      `Initialized MandatoComponent with base URL: ${config.get('mandato.baseURL')}`,
    );
  }

  private createApiClient(): AxiosInstance {
    const client = axios.create({
      baseURL: config.get('mandato.baseURL'),
    });
    client.interceptors.request.use(this.requestInterceptor.bind(this));
    return client;
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    requestConfig.headers.set('Content-Type', 'application/json');
    requestConfig.headers.set('Accept', 'application/json');

    this.logger.debug(`Request headers: ${JSON.stringify(requestConfig.headers)}`);

    return requestConfig;
  }

  public async init(): Promise<void> {
    this.rpc.registerHandler(RpcCommand.RequestMandatoDeposit, async (data: unknown) => {
      const { depositData } = data as {
        depositData: RequestDeposit;
      };

      this.logger.info(`Received data: ${JSON.stringify(data)}`);

      return this.requestDeposit(depositData);
    });
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      this.logger.info(`Request deposit data: ${JSON.stringify(depositData)}`);
      const loginResponse = await this.performLoginRequest(depositData);
      this.logger.info(`Request deposit data: ${JSON.stringify(loginResponse)}`);
      if (loginResponse?.PaymentAuthCode) {
        return this.performTransactionRequest(loginResponse.PaymentAuthCode, depositData);
      }
      throw new Error('No PaymentAuthCode received from login response');
    } catch (error) {
      this.logger.error('Request deposit failed:', (error as Error).message);
      throw error;
    }
  }

  private async performLoginRequest(depositData: RequestDeposit): Promise<LoginResponse> {
    const loginRequestData = {
      ApiUserName: config.get('mandato.apiUsername'),
      ApiPassword: config.get('mandato.apiPassword'),
      Amount: depositData.Amount,
      Currency: depositData.Currency,
      MerchantTransactionID: depositData.MerchantTransactionID,
      RedirectUrl: this.defaultReturnUrl,
      callbackUrl: this.payinCallbackUrl,
      TrxType: 'DirectBanking',
      Test: config.get('mandato.test'),
    };

    this.logger.info(`Sending login request: ${JSON.stringify(loginRequestData)}`);

    const response = await this.apiClient.post(this.loginEndpoint, loginRequestData);
    this.logger.debug(`Login response: ${JSON.stringify(response.data)}`);
    return response.data;
  }

  private async performTransactionRequest(
    authCode: string,
    depositData: RequestDeposit,
  ): Promise<unknown> {
    this.logger.info(`Transaction request deposit data: ${JSON.stringify(depositData)}`);

    const transactionRequestData = {
      ...depositData,
      callbackUrl: this.payinCallbackUrl,
      redirectSuccessUrl: this.defaultReturnUrl,
      redirectFailUrl: this.defaultReturnUrl,
      Ptoken: authCode,
    };

    this.logger.info(`Sending transaction request with authCode: ${authCode}`);

    const response = await this.apiClient.post(this.transactionEndpoint, transactionRequestData);
    this.logger.debug(`Transaction response: ${JSON.stringify(response.data)}`);
    return response.data;
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(`Processing callback data: ${JSON.stringify(callbackData)}`);
    await this.betswap.processMandatoDeposit<unknown>(callbackData);
  }
}
