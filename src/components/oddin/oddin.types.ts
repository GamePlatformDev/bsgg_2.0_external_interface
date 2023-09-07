export interface UserDetails {
  userId: string;
  nickname?: string;
  currency: string;
  language: string;
  expirationSeconds?: number;
  errorCode: number;
  errorMessage?: string;
}

export interface DebitUserResponse {
  operatorTransactionId: string;
  errorCode: number;
  errorMessage?: string;
}

export interface CreditUserResponse {
  operatorTransactionId: string;
  errorCode: number;
  errorMessage?: string;
}
