export interface GetUserBalanceInput {
  vykingId: number;
}

export interface GetUserBalanceResponse {
  vykingId: number;
  balance: number;
}

export interface DebitUserInput {
  vykingId: number;
  transferId: string;
  amount: number;
  type: string;
}

export interface DebitUserResponse {
  amount: string;
  transferId: string;
  transactionId: string;
  balance: number;
}

export interface CreditUserInput {
  vykingId: number;
  transferId: string;
  amount: number;
  type: string;
}

export interface CreditUserResponse {
  amount: string;
  transferId: string;
  transactionId: string;
  balance: number;
}
