import { CreditUserInput, CreditUserResponse, DebitUserInput, DebitUserResponse, GetUserBalanceInput, GetUserBalanceResponse, ProcessTransactionsInput, ProcessTransactionsResponse } from './betswap.types';

export interface BetswapComponentInterface {
  getUserBalance(input: GetUserBalanceInput): Promise<GetUserBalanceResponse>;
  debitUser(input: DebitUserInput): Promise<DebitUserResponse>;
  creditUser(input: CreditUserInput): Promise<CreditUserResponse>;
  processTransactions(input: ProcessTransactionsInput): Promise<ProcessTransactionsResponse>;
}
