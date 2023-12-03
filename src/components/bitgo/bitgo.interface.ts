import {
  CreateAddressResponse,
  TransactionCallbackBody,
  WithdrawFromWalletResponse,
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

  createWithdrawal(
    network: string,
    withdrawalRequest: {
      to: string;
      api_symbol: string;
      amount: number;
      request_id: string;
    },
  ): Promise<{
    status: string;
    message: {
      data: WithdrawFromWalletResponse | string;
    };
  }>;

  queryBitgoAvailableNetworks(): Promise<string[]>;

  callBackHandler(data: TransactionCallbackBody): Promise<unknown>;
}
