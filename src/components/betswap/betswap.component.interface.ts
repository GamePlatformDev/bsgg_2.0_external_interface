import { CreditUserInput, CreditUserResponse, DebitUserInput, DebitUserResponse, GetUserBalanceInput, GetUserBalanceResponse } from '../vyking/vyking.types';

export interface BetswapComponentInterface {
  getUserBalance(input: GetUserBalanceInput): Promise<GetUserBalanceResponse>;
  debitUser(input: DebitUserInput): Promise<DebitUserResponse>;
  creditUser(input: CreditUserInput): Promise<CreditUserResponse>;
}
