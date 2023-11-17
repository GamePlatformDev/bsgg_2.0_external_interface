// Get user balance interfaces
import { VykingTransactionTypes } from '@bsgg/constants/vyking';

export interface GetUserBalanceInput {
  id: string;
  userId?: number;
  vykingId?: number;
}

export interface GetUserBalanceRpcResponse {
  id: string;
  userId: string;
  vykingId?: string;
  balance: number;
  timestamp: number;
}

export interface GetUserBalanceResponse {
  id: string;
  userId: string;
  vykingId?: string;
  balance: number;
  timestamp: number;
}

// Debit user interfaces
export interface UpdateBalanceInput {
  id: string;
  userId?: number;
  vykingId?: number;
  operation: string;
  transferId: string;
  amount: number;
  type?: VykingTransactionTypes;
  purpose: string;
  description?: string;
}

export interface DebitUserRpcResponse {
  id: string;
  balance: number;
  userId: string;
  vykingId?: string;
  transferId: string;
  transactionId: string;
}

export interface UpdateBalanceResponse {
  id: string;
  userId: string;
  vykingId?: string;
  balance: number;
  transferId: string;
  transactionId: string;
}

// Credit user interfaces
export interface CreditUserInput {
  id: string;
  userId: number;
  transferId: string;
  amount: number;
  type: string;
  description: string;
}

export interface CreditUserRpcResponse {
  id: string;
  balance: number;
  vykingId: string;
  transferId: string;
  transactionId: string;
}

export interface CreditUserResponse {
  id: string;
  userId: string;
  balance: number;
  transferId: string;
  transactionId: string;
}

// Transfer interfaces
export interface TransferInput {
  id: string;
  userId: number;
  transfers: {
    transferId: string;
    amount: number;
    type: string;
    originalTransferId?: string;
    action: 'credit' | 'debit';
  }[];
}

export interface TransferRpcResponse {
  id: string;
  vykingId: string;
  balance: number;
  transfers: {
    transferId: string;
    transactionId: string;
  }[];
}

export interface TransferResponse {
  id: string;
  userId: string;
  balance: number;
  transfers: {
    transferId: string;
    transactionId: string;
  }[];
}

// Rollback interfaces
export interface RollbackInput {
  id: string;
  userId: number;
  transferId: string;
  originalTransferId: string;
  type: string;
}

export interface RollbackRpcResponse {
  id: string;
  balance: number;
  vykingId: string;
  transferId: string;
  transactionId: string;
}

export interface RollbackResponse {
  id: string;
  userId: string;
  balance: number;
  transferId: string;
  transactionId: string;
}

export type CasinoRequest = {
  userId: string;
  game: string;
  gameId: string;
  currency: string;
  finished: boolean;
  actions?: CasinoAction[];
};

export enum CasinoActionType {
  Bet = 'bet',
  Win = 'win',
  Rollback = 'rollback',
}

export type CasinoAction = {
  action: CasinoActionType;
  amount: number;
  actionId: string;
  originalActionId: string;
  jackpotContribution: number;
  jackpotWin: number;
};

export type CasinoResponse = {
  balance: number;
  gameId: string;
  transactions?: CasinoTransaction[];
};

export type CasinoTransaction = {
  actionId: string;
  txId: string;
  processedAt: string;
  bonusAmount?: number;
};
