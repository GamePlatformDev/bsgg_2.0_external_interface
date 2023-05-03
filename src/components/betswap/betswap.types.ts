export interface GetUserBalanceInput {
  id: string;
}

export interface GetUserBalanceRpcResponse {
  id: string;
  vykingId: string;
  balance: number;
  timestamp: number;
}

export interface GetUserBalanceResponse {
  id: string;
  userId: string;
  balance: number;
  timestamp: number;
}

export interface DebitUserInput {
  id: string;
  userId: string;
  transferId: string;
  amount: number;
  type: string;
  description: string;
}

export interface DebitUserRpcResponse {
  id: string;
  vykingId: string;
  transferId: string;
  ledgerId: string;
  balance: number;
}

export interface DebitUserResponse {
  id: string;
  userId: string;
  transferId: string;
  transactionId: string;
  balance: number;
}

export interface CreditUserInput {
  id: string;
  userId: string;
  transferId: string;
  amount: number;
  type: string;
  description: string;
}

export interface CreditUserRpcResponse {
  id: string;
  vykingId: string;
  transferId: string;
  ledgerId: string;
  balance: number;
}

export interface CreditUserResponse {
  id: string;
  userId: string;
  transferId: string;
  transactionId: string;
  balance: number;
}
