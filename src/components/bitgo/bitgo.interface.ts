import {
  CreateAddressInput,
  CreateAddressResponse,
  TransactionCallbackBody,
  WithdrawalInput,
  WithdrawFromWalletResponse,
} from '@bsgg/components/bitgo/bitgo.types';

export interface BitgoInterface {
  init(): Promise<void>;

  post<T>(endpoint: string, data): Promise<T>;

  get<T>(endpoint: string, params: { order: string; page: number; take: number }): Promise<T>;

  createAddress(input: CreateAddressInput): Promise<{
    status: string;
    message: {
      data: CreateAddressResponse;
    };
  }>;

  createWithdrawal(input: WithdrawalInput): Promise<{
    status: string;
    message: {
      data: WithdrawFromWalletResponse | string;
    };
  }>;

  getAvailableNetworks(): Promise<string[]>;

  callBackHandler(data: TransactionCallbackBody): Promise<unknown>;
}
