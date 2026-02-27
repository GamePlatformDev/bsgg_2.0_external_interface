import {
  BitgoAddress,
  CreateAddressInput,
  CreateWithdrawalInput,
  PubicBitgoNetwork,
  TransactionResponse,
  TransferEventBody,
} from '@bsgg/components/bitgo/bitgo.types';

export interface BitgoInterface {
  init(): Promise<void>;

  createAddress(input: CreateAddressInput): Promise<BitgoAddress>;

  createWithdrawal(input: CreateWithdrawalInput): Promise<TransactionResponse>;

  getAvailableNetworks(): PubicBitgoNetwork[];

  processTransferEvent(data: TransferEventBody): Promise<unknown>;
}
