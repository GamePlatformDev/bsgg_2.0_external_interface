import { AstroPayInterface } from '@bsgg/components/astro-pay/astro-pay.interface';
import {
  ReportingAPI,
  RequestCashoutV1,
  RequestCashoutV2,
  RequestDeposit,
} from '@bsgg/components/astro-pay/astro-pay.types';
import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';

export class AstroPayComponent implements AstroPayInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private secretKey: string;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('AstroPay');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('astroPay.apiKey');
    this.secretKey = config.get('astroPay.secretKey');

    this.apiClient = axios.create({
      baseURL: config.get('astroPay.baseURL'),
    });

    // Add a request interceptor
    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        // Add the calculated value as a header
        config.headers['Signature'] = crypto
          .createHmac('sha256', this.secretKey)
          .update(JSON.stringify(config.data))
          .digest('hex');
        // Add the API-KEY as a header
        config.headers['Merchant-Gateway-Api-Key'] = this.apiKey;
      }

      return config;
    });
  }

  init() {}

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v1/deposit/init', depositData);
    return response.data;
  }

  public async requestCashoutV1(cashoutData: RequestCashoutV1): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v1/cashout', cashoutData);
    return response.data;
  }

  public async requestCashoutV2(cashoutData: RequestCashoutV2): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v2/cashout/init', cashoutData);
    return response.data;
  }

  public async getDepositStatus(depositId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v1/deposit/${depositId}/status`);
    return response.data;
  }

  public async getCashoutV1Status(cashoutId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v1/cashout/${cashoutId}/status`);
    return response.data;
  }

  public async getCashoutV2Status(cashoutId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v2/cashout/${cashoutId}/status`);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get('/merchant/v1/balance');
    return response.data;
  }

  public async getTransactionDetails(transactionId: string): Promise<unknown> {
    const response = await this.apiClient.get(`/merchant/v1/transaction/${transactionId}/details`);
    return response.data;
  }

  public async validateBankAccount(bankAccountData: unknown): Promise<unknown> {
    const response = await this.apiClient.post(
      '/merchant/v1/bank_account/validate',
      bankAccountData,
    );
    return response.data;
  }

  public async generateReport(reportData: ReportingAPI): Promise<unknown> {
    const response = await this.apiClient.post('/merchant/v1/report', reportData);
    return response.data;
  }

  public async callBackHandler(data: any) {}
}
