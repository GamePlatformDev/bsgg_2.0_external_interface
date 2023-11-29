import {
  Address,
  CreateAddressResponse,
  NetworkResponse,
  ResendCallbackRequest,
  ResendCallbackResponse,
  SignData,
  TxResponse,
  TransactionCallbackBody,
} from '@bsgg/components/bitgo/bitgo.types';

export interface BitgoInterface {
  init(): Promise<void>;

  post<T>(endpoint: string, data): Promise<T>;

  get<T>(endpoint: string, params: { order: string; page: number; take: number }): Promise<T>;

  createAddress(
    network: string,
    label: string,
  ): Promise<{
    status: string;
    message: {
      data: CreateAddressResponse;
    };
  }>;

  queryBitgoAvailableNetworks(): Promise<string[]>;

  queryBitgoAvailableCurrencies(): Promise<string[]>;

  callBackHandler(data: TransactionCallbackBody): Promise<unknown>;
}
