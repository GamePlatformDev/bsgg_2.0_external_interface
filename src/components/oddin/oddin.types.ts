export interface UserDetails {
  userId?: string;
  nickname?: string;
  currency?: string;
  language?: string;
  expirationSeconds?: number;
  errorCode: number;
  errorMessage?: string;
}

export interface DebitUserResponse {
  operatorTransactionId?: string;
  errorCode: number;
  errorMessage?: string;
}

export interface CreditUserResponse {
  operatorTransactionId?: string;
  errorCode: number;
  errorMessage?: string;
}

export interface TicketAmount {
  amount: number;
  tax: number;
  totalAmount: number;
}

export interface Ticket {
  stake: TicketAmount;
  wonAmount: TicketAmount;
  possibleWinAmount: TicketAmount;
  status: string;
}

export interface Amount {
  amount: number;
  tax: number;
  totalAmount: number;
}

export interface DebitUserBody {
  token: string;
  userId: string;
  currency: string;
  amount: Amount;
  description: string;
  transactionId: string;
  ticketId: string;
  transactionType: number;
  creditOperatorTransactionId: string;
  creditTransactionId: string;
  ticket: Ticket;
}

export interface CreditUserBody {
  token: string;
  userId: string;
  currency: string;
  amount: Amount;
  description: string;
  transactionId: string;
  debitOperatorTransactionId: string;
  debitTransactionId: string;
  ticketId: string;
  transactionType: number;
  ticket: Ticket;
}

export type FindUserInput = {
  id?: string | null;
  email?: string | null;
  address?: string | null;
};
