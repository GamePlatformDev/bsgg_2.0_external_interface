interface TransactionType {
  transferId: string;
  amount: number;
  type: string;
  description: string;
}

interface TransactionResponseType {
  transferId: string;
  transactionId: string;
}

export interface GetUserBalanceInput {
  id: string;
  userId: number;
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

export interface DebitUserInput extends TransactionType {
  id: string;
  userId: number;
}

export interface DebitUserRpcResponse extends TransactionResponseType {
  id: string;
  balance: number;
  vykingId: string;
}

export interface DebitUserResponse extends TransactionResponseType {
  id: string;
  userId: string;
  balance: number;
}

export interface CreditUserInput extends TransactionType {
  id: string;
  userId: number;
}

export interface CreditUserRpcResponse extends TransactionResponseType {
  id: string;
  balance: number;
  vykingId: string;
}

export interface CreditUserResponse extends TransactionResponseType {
  id: string;
  userId: string;
  balance: number;
}

export interface ProcessTransactionsInput {
  id: string;
  userId: number;
  transactions: [TransactionType]
}

export interface ProcessTransactionsRpcResponse {
  id: string;
  vykingId: string;
  balance: number;
  transactions: [TransactionResponseType]
}

export interface ProcessTransactionsResponse {
  id: string;
  userId: string;
  balance: number;
  transactions: [TransactionResponseType]
}
