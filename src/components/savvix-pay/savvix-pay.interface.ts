import {
  Address,
  AddressMeta,
  BalanceResponse,
  CurrencyResponse,
  DepositRecord,
  DepositRequest,
  DepositRequestRecord,
  DepositRequestResponseData,
  GasTankBalanceResponse,
  GatheringDetailsResponse,
  NetworkResponse,
  ResendCallbackRequest,
  ResendCallbackResponse,
  SignData,
  TransactionCallbackBody,
  WithdrawalOrder,
  WithdrawalRequest,
  WithdrawalResponse,
} from '@bsgg/components/savvix-pay/savvix-pay.types';

export interface SavvixPayInterface {
  init(): Promise<void>;

  post<T>(endpoint: string, data: SignData): Promise<T>;

  get<T>(endpoint: string, params: { order: string; page: number; take: number }): Promise<T>;

  createGenericAddress(
    network: string,
    api_symbol: string,
    label: string[],
  ): Promise<{
    status: string;
    message: { data: Address[]; label: string };
  }>;

  getAllAddresses(
    network: string,
    order?: string,
    page?: number,
    take?: number,
  ): Promise<{
    status: string;
    message: { data: Address[]; meta: AddressMeta };
  }>;

  getAllDepositRecords(
    network: string,
    order?: string,
    page?: number,
    take?: number,
  ): Promise<{
    status: string;
    message: { data: DepositRecord[]; meta: AddressMeta };
  }>;

  submitDepositRequest(
    network: string,
    depositRequest: DepositRequest,
  ): Promise<{
    status: string;
    message: { data: DepositRequestResponseData };
  }>;

  getAllDepositRequests(
    network: string,
    order?: string,
    page?: number,
    take?: number,
    api_symbol?: string,
    status?: string,
  ): Promise<{
    status: string;
    message: { data: DepositRequestRecord[]; meta: AddressMeta };
  }>;

  createWithdrawal(
    network: string,
    withdrawalRequest: WithdrawalRequest,
  ): Promise<WithdrawalResponse>;

  getAllWithdrawalOrders(
    network: string,
    order?: string,
    page?: number,
    take?: number,
    api_symbol?: string,
    status?: string,
    start?: Date,
    end?: Date,
  ): Promise<{
    status: string;
    message: { data: WithdrawalOrder[]; meta: AddressMeta };
  }>;

  getAllGatheringDetails(
    network: string,
    order: 'DESC',
    page?: number,
    take?: number,
  ): Promise<GatheringDetailsResponse>;

  resendCallback(requestData: ResendCallbackRequest): Promise<ResendCallbackResponse>;

  checkGasTankBalance(network: string): Promise<GasTankBalanceResponse>;

  checkSupportNetwork(): Promise<NetworkResponse>;

  queryBalances(): Promise<BalanceResponse>;

  querySupportedCurrencies(): Promise<CurrencyResponse>;

  callBackHandler(data: TransactionCallbackBody): Promise<unknown>;
}
