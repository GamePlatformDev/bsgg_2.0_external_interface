import {
  BitbloxUpdateTransactionInput,
  BitbloxUpdateTransactionResponse,
  BitbloxUserResponse,
} from './bitblox.types';

export interface BitbloxInterface {
  user(authToken: string): Promise<BitbloxUserResponse>;

  updateTransaction(
    input: BitbloxUpdateTransactionInput,
  ): Promise<BitbloxUpdateTransactionResponse>;
}
