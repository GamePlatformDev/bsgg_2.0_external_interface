import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

import { CallbackBody, ContiantRequestPayload } from './contiant.types';
import { BetswapComponent } from '@bsgg/components/betswap';

export class ContiantComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private readonly payinCallbackUrl: string;
  private readonly defaultReturnUrl: string;
  private readonly loginEndpoint: string = '/token';
  private readonly transactionEndpoint: string = '/payments';
  private accessToken: string | null = null;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('contiant');
    this.payinCallbackUrl = config.get('contiant.payinCallbackUrl');
    this.defaultReturnUrl = config.get('contiant.returnUrl');

    this.apiClient = this.createApiClient();
    this.logger.info(
      `Initialized ContiantComponent with base URL: ${config.get('contiant.baseURL')}`,
    );
  }

  private createApiClient(): AxiosInstance {
    const client = axios.create({
      baseURL: config.get('contiant.baseURL'),
    });
    client.interceptors.request.use(this.requestInterceptor.bind(this));
    return client;
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    requestConfig.headers.set('Accept', 'application/json');
    requestConfig.headers.set('Content-Type', 'application/json');
    if (this.accessToken) {
      requestConfig.headers.set('Authorization', `Bearer ${this.accessToken}`);
    }
    // Set Content-Type dynamically
    requestConfig.headers.set(
      'Content-Type',
      requestConfig.url === this.loginEndpoint
        ? 'application/x-www-form-urlencoded'
        : 'application/json',
    );
    this.logger.debug(`Request headers: ${JSON.stringify(requestConfig.headers)}`);
    return requestConfig;
  }

  public async init(): Promise<void> {
    this.rpc.registerHandler(RpcCommand.RequestContiantDeposit, (data) =>
      this.requestDeposit(data as ContiantRequestPayload),
    );
  }

  public async requestDeposit(data: ContiantRequestPayload): Promise<unknown> {
    try {
      this.logger.info(`Request deposit data: ${JSON.stringify(data)}`);
      const loginResponse = await this.performLoginRequest();
      if (loginResponse.access_token) {
        this.accessToken = loginResponse.access_token;
        return this.performTransactionRequest(data);
      }
      throw new Error('No access_token received from login response');
    } catch (error) {
      this.logger.error('Request deposit failed:', (error as Error).message);
      throw error;
    }
  }

  private async performLoginRequest(): Promise<{ access_token: string }> {
    const loginRequestData = new URLSearchParams({
      client_id: config.get('contiant.clientId'),
      client_secret: config.get('contiant.clientSecret'),
    });

    this.logger.info(`Sending login request with client credentials.`);
    const response = await this.apiClient.post(this.loginEndpoint, loginRequestData.toString());
    this.logger.debug(`Login response: ${JSON.stringify(response.data)}`);
    return response.data;
  }

  private async performTransactionRequest(depositData: ContiantRequestPayload): Promise<unknown> {
    this.logger.info(`Transaction request deposit data: ${JSON.stringify(depositData)}`);

    const transactionRequestData = {
      ...depositData,
      returnUrl: depositData.returnUrl,
      failUrl: depositData.returnUrl,
    };

    this.logger.info(`Sending transaction request with bearer token authorization`);
    const response = await this.apiClient.post(this.transactionEndpoint, transactionRequestData, {
      headers: { 'Content-Type': 'application/json' },
    });
    this.logger.debug(`Transaction response: ${JSON.stringify(response.data)}`);
    return response.data;
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(`Processing callback data: ${JSON.stringify(callbackData)}`);
    await this.betswap.processContiantDeposit<unknown>(callbackData);
  }
}
