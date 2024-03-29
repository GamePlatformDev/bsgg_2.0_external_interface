import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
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
import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';

export class KiberpayComponent implements KiberpayInterface {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private authKey: string;
  private accessToken: string;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;
  private privateKey: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('kiberbay');
    this.authKey = config.get('kiberpay.authKey');
    this.accessToken = config.get('kiberpay.accessToken');
    this.payinCallbackUrl = config.get('kiberpay.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('kiberpay.payoutCallbackUrl');
    this.privateKey = config.get('kiberpay.privateKey');
    this.apiClient = axios.create({
      baseURL: config.get('kiberpay.baseURL'),
    });
    this.logger.info(`base url: ${config.get('kiberpay.baseURL')}`);

    this.apiClient.interceptors.request.use(async (config) => {
      if (config.data) {
        config.headers['Content-Type'] = 'application/json';
        config.headers['Accept'] = 'application/json';
        config.headers['Authorization'] = `AccessToken ${this.accessToken}`;
        config.headers['X-User-Authorization'] = `Basic ${this.authKey}`;

        this.logger.info(`Config data: ${JSON.stringify(config.data)}`);
        const normalizedRow = await this.createNormalizedRow(config.data);
        const privateKey = this.privateKey?.replace(/\\n/g, '\n');
        this.logger.info(`Private key ${privateKey}`);
        const normalizedRowBuffer = Buffer.from(normalizedRow, 'utf-8');
        config.headers['Signature'] = await this.generateSignature(normalizedRowBuffer, privateKey);
      }
      this.logger.info(`Request headers: ${JSON.stringify(config.headers)}`);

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

      const response = await this.apiClient.post('/api/v2/inrequest', requestData);
      this.logger.info(JSON.stringify(response.data));

      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    this.logger.info(JSON.stringify(cashoutData));

    try {
      const cashoutObject = {
        merchant_uid: cashoutData.merchant_uid,
        amount: Number(cashoutData.amount).toFixed(2),
        currency: cashoutData.currency,
        pan: cashoutData.pan?.replace(/\s/g, ''),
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
    const response = await this.apiClient.post(`/api/v2/inreg_status`, depositStatusData);
    return response.data;
  }

  public async getCashoutStatus(cashoutStatusData: RequestCashoutStatus): Promise<unknown> {
    const response = await this.apiClient.post(`/api/v1/w_status`, cashoutStatusData);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/api/v1/balance');
    return response.data;
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    await this.betswap.processKiberpayDeposit<unknown>(callbackData);
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody): Promise<void> {
    await this.betswap.processKiberpayWithdrawal<unknown>(data);
  }

  async createNormalizedRow(data) {
    const parameters = ['merchant_uid', 'amount', 'currency', 'pan']
      .filter((key) => data[key] !== undefined)
      .map((key) => data[key]);
    return parameters.join(';') + ';';
  }

  async signData(normalizedRow: string, privateKey: string): Promise<string> {
    try {
      const normalizedRowBuffer = Buffer.from(normalizedRow, 'utf-8');

      if (!privateKey) {
        throw new Error('Private key not found in environment variables');
      }

      const hash = crypto.createHash('sha256').update(normalizedRowBuffer).digest();
      const signer = crypto.createSign('RSA-SHA256');
      signer.update(hash);
      return signer.sign(
        {
          key: privateKey,
          padding: crypto.constants.RSA_PKCS1_PADDING,
        },
        'base64',
      );
    } catch (error) {
      console.error('Error signing data:', (error as Error).message);
      throw new Error('Failed to sign data');
    }
  }

  async generateSignature(buffer, privateKey) {
    const sign = crypto.createSign('sha256');
    sign.write(buffer);
    sign.end();
    return sign.sign(privateKey, 'base64');
  }
}
