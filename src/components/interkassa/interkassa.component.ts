import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { RequestCashout } from '@bsgg/components/interkassa';
import {
  CallbackBody,
  CashOutCallbackBody,
  RequestDeposit,
} from '@bsgg/components/interkassa/interkassa.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';
import * as querystring from 'querystring';

export class InterkassaComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly apiKey: string;
  private readonly checkoutId: string;
  private readonly purseId: string;
  private readonly apiClient: AxiosInstance;
  private readonly betswap: BetswapComponent;
  private externalIntrfaceBaseUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('interkassa');
    this.apiKey = config.get('interkassa.apiKey');
    this.checkoutId = config.get('interkassa.checkoutId');
    this.purseId = config.get('interkassa.purseId');
    this.apiClient = axios.create({ baseURL: config.get('interkassa.baseURL') });
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
    this.logger.info(`base url: ${config.get('interkassa.baseURL')}`);
    this.externalIntrfaceBaseUrl = config.get('app.baseUrl');
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    requestConfig.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    requestConfig.headers['Accept'] = 'application/json';
    requestConfig.headers['Authorization'] = this.apiKey;

    const filteredHeaders = { ...requestConfig.headers };
    delete filteredHeaders['Authorization'];
    this.logger.info(JSON.stringify({ ...requestConfig.headers }));

    return requestConfig;
  }

  private async createNormalizedRow(data): Promise<string> {
    const filteredParams = Object.keys(data)
      .filter((key) => key.startsWith('ik_'))
      .sort();

    return (
      filteredParams.reduce((acc, key) => {
        const value = data[key];
        const valueToAppend = Array.isArray(value) ? value.sort().join(':') : value;
        return acc + `${key}:${valueToAppend}:`;
      }, '') + this.apiKey
    );
  }

  private async generateSignature(normalizedRow): Promise<string> {
    const hash = crypto.createHash('sha256');
    hash.update(normalizedRow);
    return hash.digest('base64');
  }

  private async sendInterkassaRequest(url: string, requestData: any): Promise<any> {
    const encodedData = querystring.stringify(requestData);
    const response = await this.apiClient.post(url, encodedData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return response.data;
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.RequestInterkassaDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.GetInterkassaTransactionStatus, (transactions_id) =>
      this.getTransactionStatus(transactions_id as number[]),
    );

    this.rpc.registerHandler(RpcCommand.RequestInterkassaCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );
  }

  async requestDeposit(depositData: RequestDeposit) {
    try {
      const params = {
        ...depositData,
        ik_co_id: this.checkoutId,
        ik_int: 'json',
      };
      const row = await this.createNormalizedRow(params);
      this.logger.info(`Row - ${row}`);

      const requestData = { ...params, ik_sign: await this.generateSignature(row) };
      const response = await this.sendInterkassaRequest('https://sci.interkassa.com/', requestData);

      this.logger.info(JSON.stringify(response));
      return response;
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
      throw error;
    }
  }

  async requestCashout(cashoutData: RequestCashout): Promise<any> {
    try {
      const params = {
        ...cashoutData,
        purseId: this.purseId,
        calcKey: 'psPayeeAmount',
        action: 'process',
        useShortAlias: true,
      };
      const response = await this.sendInterkassaRequest('https://sci.interkassa.com/', params);

      if (response.data && response.data.errorMsg === 'Internal Error') {
        throw new Error('Failed to process cashout due to an internal error');
      }

      return response;
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
      throw error;
    }
  }

  async getTransactionStatus(transactions_id: number[]): Promise<any> {
    const response = await this.apiClient.post(`/api/v3/get-status-transaction/`, {
      transactions_id,
    });
    return response.data;
  }

  async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processInterkassaDeposit<unknown>(callbackData);
  }

  async cashoutCallBackHandler(callbackData: CashOutCallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processInterkassaWithdrawal<unknown>(callbackData);
  }
}
