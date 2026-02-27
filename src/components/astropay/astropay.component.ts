import { AstropayInterface } from '@bsgg/components/astropay/astropay.interface';
import {
  AstropayConfig,
  AstropayDepositRequestApiResponse,
  AstropayDepositRequestInput,
  AstropayDepositRequestPayload,
  AstropayDepositRequestResponse,
  AstropayDepositRequestRpcPayload,
  AstropayRpcResponse,
  AstropayWithdrawRequestApiResponse,
  AstropayWithdrawRequestInput,
  AstropayWithdrawRequestPayload,
  AstropayWithdrawRequestResponse,
  AstropayWithdrawRequestRpcPayload,
  ReportingAPI,
  RequestCashoutV1,
  RequestCashoutV2,
} from '@bsgg/components/astropay/astropay.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';

export class AstropayComponent implements AstropayInterface {
  private readonly logger: Logger;
  private readonly apiClient: AxiosInstance;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private readonly config: AstropayConfig;

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config: AstropayConfig) {
    this.logger = new Logger('Astropay');
    this.betswap = betswap;
    this.config = config;

    this.apiClient = axios.create({ baseURL: config.apiUrl });

    // Add a request interceptor
    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      // Add the API-KEY as a header
      config.headers['Merchant-Gateway-Api-Key'] = this.apiClient;
      if (!config.data) return config;

      // Sign payload
      const signature = this.generateSignature(Buffer.from(JSON.stringify(config.data)));
      if (signature) {
        config.headers['Signature'] = signature;
      }
      return config;
    });

    this.apiClient.interceptors.response.use(
      (response) => response,
      getErrorInterceptor(this.logger),
    );

    rpc.registerHandler(RpcCommand.CreateAstropayDeposit, async (data: unknown) =>
      this.createDepositRequest(data as AstropayDepositRequestInput),
    );

    rpc.registerHandler(RpcCommand.CreateAstropayWithdrawal, async (data) =>
      this.createWithdrawRequest(data as AstropayWithdrawRequestInput),
    );
  }

  async createDepositRequest(
    input: AstropayDepositRequestInput,
  ): Promise<AstropayDepositRequestResponse> {
    const { id, userId, amount, currencyCode } = input;
    this.logger.info(`Creating new deposit request for ${amount}${currencyCode} from #${userId}`);
    const payload = {
      amount,
      currency: currencyCode,
      country: input.country,
      merchant_deposit_id: id,
      callback_url: `${this.config.baseUrl}/astropay/deposit`,
      redirect_url: input.redirectUrl,
      user: {
        merchant_user_id: input.userId,
      },
      product: {
        mcc: this.config.mcc,
        category: 'gambling',
        merchant_code: this.config.merchantCode,
        description: 'Deposit Funds',
      },
      visual_info: {
        merchant_name: this.config.merchantName,
      },
    };

    const { data } = await this.apiClient.post<AstropayDepositRequestApiResponse>(
      '/merchant/v1/deposit/init',
      payload,
    );

    const { status, url, type } = data;
    return {
      id: data.merchant_deposit_id,
      txId: data.deposit_external_id,
      status,
      url,
      type,
    };
  }

  async createWithdrawRequest(
    input: AstropayWithdrawRequestInput,
  ): Promise<AstropayWithdrawRequestResponse> {
    const { id, amount, userId, currencyCode, country, phone } = input;
    const payload = {
      amount,
      currency: currencyCode,
      country,
      merchant_cashout_id: id,
      callback_url: `${this.config.baseUrl}/astropay/withdrawal`,
      user: {
        merchant_user_id: userId,
        phone,
      },
    };

    const { data } = await this.apiClient.post<AstropayWithdrawRequestApiResponse>(
      '/merchant/v1/cashout',
      payload,
    );

    return { id: data.merchant_cashout_id, txId: data.cashout_id, status: data.status };
  }

  async processDeposit(input: AstropayDepositRequestPayload) {
    const payload: AstropayDepositRequestRpcPayload = {
      id: input.merchant_deposit_id,
      txId: input.deposit_external_id,
      userId: input.merchant_user_id,
      status: input.status,
      endStatusDate: input.end_status_date,
    };
    const { id, status } = payload;
    this.logger.info(`Processing incoming deposit callback ${id} => ${payload.status}`);
    const data = await this.betswap.sendRequest<AstropayRpcResponse>(
      BetswapCommands.ProcessAstropayDeposit,
      payload,
    );
    const message = data.message ? `(${data.message})` : '';
    this.logger.info(`Deposit #${id} processed: ${data.result} ${message}`);
    return data;
  }

  async processWithdrawal(input: AstropayWithdrawRequestPayload) {
    const { merchant_cashout_id: id, status } = input;
    const payload: AstropayWithdrawRequestRpcPayload = {
      id,
      status,
      endStatusDate: input.end_status_date,
      txId: input.cashout_id,
    };
    this.logger.info(`Processing incoming withdraw callback ${id} => ${status}`);
    const data = await this.betswap.sendRequest<AstropayRpcResponse>(
      BetswapCommands.ProcessAstropayWithdrawal,
      payload,
    );
    const message = data.message ? `(${data.message})` : '';
    this.logger.info(`Withdraw #${id} processed: ${data.result} ${message}`);
    return data;
  }

  generateSignature(payload: Buffer): string | null {
    if (!this.config.secretKey) return null;
    return crypto.createHmac('sha256', this.config.secretKey).update(payload).digest('hex');
  }

  verifySignature(payload: Buffer, signature: string): boolean {
    const own = this.generateSignature(payload);
    if (!own) {
      this.logger.warn(`Signature verification skipped. Unable to generate own signatures`);
      return true;
    }
    return own === signature;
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
}
