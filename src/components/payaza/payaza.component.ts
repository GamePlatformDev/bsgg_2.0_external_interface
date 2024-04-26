import { BetswapComponent } from '@bsgg/components/betswap';
import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { PayazaInterface } from '@bsgg/components/payaza/payaza.interface';
import {
  CashOutCallbackBody,
  DepositStatus,
  RequestCashout,
  RequestDeposit,
  TransactionCallbackBody,
} from '@bsgg/components/payaza/payaza.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

import { RpcCommand, RpcComponent } from '../common/rpc';
import { BANK_TRANSFER, GHS, NGN } from './payaza.constants';

export class PayazaComponent implements PayazaInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private encodedApiKey: string;
  private tenantID: string;
  private depositBaseURL: string;
  private payazaAccountReference: string;
  private payazaAccountBusinessPin: string;
  private payazaGhanaAccountBusinessPin: string;
  private payazaGhanaAccountReference: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.logger = new Logger('payaza');
    this.rpc = rpc;
    this.betswap = betswap;
    this.apiKey = config.get('payaza.apiKey');
    this.encodedApiKey = config.get('payaza.encodedApiKey');
    this.tenantID = config.get('payaza.tenantID');
    this.depositBaseURL = config.get('payaza.depositBaseURL');
    this.payazaAccountReference = config.get('payaza.accountReference');
    this.payazaGhanaAccountReference = config.get('payaza.ghanaAccountReference');
    this.payazaAccountBusinessPin = config.get('payaza.businessPin');
    this.payazaGhanaAccountBusinessPin = config.get('payaza.ghanaBusinessPin');
    this.apiClient = axios.create({
      baseURL: config.get('payaza.baseURL'),
    });

    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      config.headers['Content-Type'] = 'application/json';
      config.headers['Authorization'] = `Payaza ${this.encodedApiKey}`;
      config.headers['x-TenantID'] = this.tenantID;

      return config;
    });
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.RequestPayazaDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.RequestPayazaCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );

    this.rpc.registerHandler(RpcCommand.GetPayazaMerchantBalance, () => this.getMerchantBalance());

    this.logger.info('RPC server is up and running');
  }

  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    this.setAccountDetailsBasedOnTransactionType(cashoutData);

    try {
      const response = await this.apiClient.post('/live/payout-receptor/payout', cashoutData);
      return response.data;
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  private setAccountDetailsBasedOnTransactionType(cashoutData: RequestCashout): void {
    const isBankTransferNGN =
      cashoutData.transaction_type === BANK_TRANSFER &&
      cashoutData.service_payload.currency === NGN;
    const isTransferGHS = cashoutData.service_payload.currency === GHS;

    if (isBankTransferNGN) {
      this.setNigeriaBankTransferDetails(cashoutData);
    } else if (isTransferGHS) {
      this.setGhanaTransferDetails(cashoutData);
    }
  }

  private setNigeriaBankTransferDetails(cashoutData: RequestCashout): void {
    cashoutData.service_payload.account_reference = this.payazaAccountReference;
    cashoutData.service_payload.transaction_pin = this.payazaAccountBusinessPin;
  }

  private setGhanaTransferDetails(cashoutData: RequestCashout): void {
    cashoutData.service_payload.account_reference = this.payazaGhanaAccountReference;
    cashoutData.service_payload.transaction_pin = this.payazaGhanaAccountBusinessPin;
  }

  public async getCashoutStatus(cashoutId: string): Promise<unknown> {
    const response = await this.apiClient.get(
      `/live/payazaaccount/api/v1/mainaccounts/merchant/transaction/${cashoutId}`,
    );
    return response.data;
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    return {
      transaction_reference: depositData.transactionReference,
      merchant_key: this.apiKey,
    };
  }

  public async getDepositStatus(depositStatusData: DepositStatus): Promise<unknown> {
    const response = await this.apiClient.post(
      `/card_charge/transaction_status`,
      depositStatusData,
    );
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get(
      '/live/payaza-account/api/v1/mainaccounts/merchant/enquiry/main',
    );
    return response.data;
  }

  public async getTransactionDetails(transactionId: string): Promise<unknown> {
    const response = await this.apiClient.get(
      `/live/payaza-account/api/v1/mainaccounts/merchant/transaction/${transactionId}`,
    );
    return response.data;
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody): Promise<void> {
    await this.betswap.processPayazaWithdrawal<unknown>(data);
  }

  public async callBackHandler(data: TransactionCallbackBody) {
    await this.betswap.processPayazaDeposit<unknown>(data);
  }
}
