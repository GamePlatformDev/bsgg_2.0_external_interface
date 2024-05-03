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
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private checkoutId: string;
  private purseId: string;
  private externalIntrfaceBaseUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('interkassa');
    this.apiClient = axios.create({
      baseURL: config.get('interkassa.baseURL'),
    });
    this.logger.info(`base url: ${config.get('interkassa.baseURL')}`);
    this.apiKey = config.get('interkassa.apiKey');
    this.checkoutId = config.get('interkassa.checkoutId');
    this.purseId = config.get('interkassa.purseId');
    this.externalIntrfaceBaseUrl = config.get('app.baseUrl');
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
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

  async requestDeposit(depositData) {
    try {
      const params = {
        ...depositData,
        ik_co_id: this.checkoutId,
        ik_ia_u: `${this.externalIntrfaceBaseUrl}/interkassa/callback`,
        ik_ia_m: 'POST',
        ik_int: 'json',
      };
      const row = await this.createNormalizedRow(params);
      const requestData = { ...params, ik_sign: await this.generateSignature(row) };
      const encodedData = querystring.stringify(requestData);
      const response = await axios.post('https://sci.interkassa.com/', encodedData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      return response.data;
    } catch (error) {
      this.logger.error((error as Error).message);
      throw error;
    }
  }

  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    try {
      const params = {
        ...cashoutData,
        purseId: this.purseId,
        calcKey: 'psPayeeAmount',
        action: 'process',
        useShortAlias: true,
      };
      const row = await this.createNormalizedRow(params);
      const requestData = { ...params, ik_sign: await this.generateSignature(row) };
      const encodedData = querystring.stringify(requestData);
      const response = await axios.post('https://sci.interkassa.com/', encodedData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      return response.data;

      if (response.data && response.data.errorMsg === 'Internal Error') {
        throw new Error('Failed to process cashout due to an internal error');
      }

      return response.data;
    } catch (e) {
      this.logger.error(JSON.stringify(e));
      this.logger.error((e as Error).message);
    }
  }

  public async getTransactionStatus(transactions_id: number[]): Promise<unknown> {
    const response = await this.apiClient.post(`/api/v3/get-status-transaction/`, {
      transactions_id,
    });
    return response.data;
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processInterkassaDeposit<unknown>(callbackData);
  }

  public async cashoutCallBackHandler(callbackData: CashOutCallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processInterkassaWithdrawal<unknown>(callbackData);
  }

  async createNormalizedRow(data) {
    const filteredParams = Object.keys(data)
      .filter((key) => key.startsWith('ik_'))
      .sort();

    return (
      filteredParams.reduce((acc, key) => {
        const value = data[key];
        const valueToAppend = Array.isArray(value) ? value.sort().join(':') : value; // Handle arrays
        return acc + `${key}:${valueToAppend}:`;
      }, '') + this.apiKey
    );
  }

  async generateSignature(normalizedRow) {
    const hash = crypto.createHash('sha256');
    hash.update(normalizedRow);
    return hash.digest('base64');
  }
}
