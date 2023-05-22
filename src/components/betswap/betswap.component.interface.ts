import { CreditUserInput, CreditUserResponse, DebitUserInput, DebitUserResponse, GetUserBalanceInput, GetUserBalanceResponse, TransferInput, TransferResponse } from './betswap.types';

export interface BetswapComponentInterface {
  getUserBalance(input: GetUserBalanceInput): Promise<GetUserBalanceResponse>;
  debitUser(input: DebitUserInput): Promise<DebitUserResponse>;
  creditUser(input: CreditUserInput): Promise<CreditUserResponse>;
  transfer(input: TransferInput): Promise<TransferResponse>;
}
