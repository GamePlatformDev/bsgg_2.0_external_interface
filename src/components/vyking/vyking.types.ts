enum DebitType {
  CasinoBet
}

enum CreditType {
  CasinoWin
}

export interface GetUserBalanceInput {
  id: string;
}

export interface GetUserBalanceResponse {
  id: string;
  userId: string;
  balance: string;
  timestamp: string;
}

export interface DebitUserInput {
  id: string;
  userId: string;
  transferId: number;
  amount: string;
  type: DebitType;
  description: string;
}

export interface DebitUserResponse {
  id: string;
  userId: string;
  transferId: number;
  balance: number;
}

export interface CreditUserInput {
  id: string;
  userId: string;
  transferId: number;
  amount: string;
  type: CreditType;
  description: string;
}

export interface CreditUserResponse {
  id: string;
  userId: string;
  transferId: number;
  transactionId: string;
  balance: number;
}
