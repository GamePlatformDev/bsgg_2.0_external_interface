import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  CallbackBody,
  CashOutCallbackBody,
  RequestCashout,
  RequestDeposit,
} from '@bsgg/components/mid88/mid88.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import * as console from 'console';

export class Mid88Component {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private secret: string;
  private INRMidId: number;
  private BDTMidId: number;
  private bkashMidId: number;
  private nagadMidId: number;
  private rocketMidId: number;
  private upiMidId: number;
  private bankTransferMidId: number;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;
  private returnUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('mid88');
    this.apiKey = config.get('mid88.apiKey');
    this.secret = config.get('mid88.secret');
    this.INRMidId = config.get('mid88.inrMidId');
    this.BDTMidId = config.get('mid88.bdtMidId');
    this.bkashMidId = config.get('mid88.bkashMidId');
    this.nagadMidId = config.get('mid88.nagadMidId');
    this.rocketMidId = config.get('mid88.rocketMidId');
    this.upiMidId = config.get('mid88.upiMidId');
    this.bankTransferMidId = config.get('mid88.bankTransferMidId');
    this.payinCallbackUrl = config.get('mid88.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('mid88.payoutCallbackUrl');
    this.returnUrl = config.get('mid88.returnUrl');
    this.apiClient = axios.create({
      baseURL: config.get('mid88.baseURL'),
    });
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    requestConfig.headers['Content-Type'] = 'application/json';
    requestConfig.headers['Accept'] = 'application/json';
    requestConfig.headers['apiKey'] = this.apiKey;

    this.logger.info(JSON.stringify(requestConfig.headers));

    return requestConfig;
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.RequestMid88Deposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.RequestMid88Cashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );

    this.rpc.registerHandler(RpcCommand.GetMid88MerchantBalance, () => this.getMerchantBalance());
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      const requestData = {
        ...depositData,
        method:"UPI",
        callbackUrl: this.payinCallbackUrl,
        returnUrl: depositData.returnUrl,
      };

      console.log(`Request Desposit Data: ${JSON.stringify(requestData)}`);
      const response = await this.apiClient.post('/api/v1/external/payment/hosted', requestData);

      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  private determineMidId(paymentMethod?: string): number {
    const paymentMethodMap: Record<string, number> = {
      bkash: this.bkashMidId,
      nagad: this.nagadMidId,
      rocket: this.rocketMidId,
      upi: this.upiMidId,
      bank_transfer: this.bankTransferMidId,
    };

    if (paymentMethod) {
      const lowerCasedMethod = paymentMethod.toLowerCase();
      if (lowerCasedMethod in paymentMethodMap) {
        return paymentMethodMap[lowerCasedMethod];
      }
    }

    // Return 1430 as the default midId value
    return 1430;
  }

  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    const defaultReturnUrl = 'https://betswap.gg';
    try {
      const cashoutObject = {
        ...cashoutData,
        callbackUrl: this.payoutCallbackUrl,
        returnUrl: defaultReturnUrl,
        method: 'BANK_TRANSFER',
        // midId: this.determineMidId(cashoutData.paymentMethod),
      };

      this.logger.info(`Payout request ${JSON.stringify(cashoutObject)}`);

      if ('paymentMethod' in cashoutObject) {
        delete (cashoutObject as { paymentMethod?: unknown }).paymentMethod;
      }

      this.logger.info(`After Payout request ${JSON.stringify(cashoutObject)}`);

      const payoutResponse = await this.apiClient.post(
        '/api/v5/external/payout/s2s',
        cashoutObject,
      );
      return payoutResponse.data;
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
    await this.betswap.processMid88Deposit<unknown>(callbackData);
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody): Promise<void> {
    await this.betswap.processMid88Withdrawal<unknown>(data);
  }
}
