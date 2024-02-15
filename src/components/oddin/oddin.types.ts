export type OddinConfig = {
  apiKey: string;
  ipList: string;
  jwtSecret: string;
  jwtExpire: number;
};

export type OddinTokenPayload = {
  userId: string;
  currencyCode: string;
};

export type JwtTokenMeta = {
  iat: number;
  exp?: number;
};

export type OddinUser = {
  userId?: string;
  nickname?: string;
  currency?: string;
  language?: string;
  expirationSeconds?: number;
  errorCode: number;
  errorMessage?: string;
};

export type OddinTxRpcResponse = {
  result: OddinProcessResult;
  transactionId?: string;
  errorMessage?: string;
};

export type ProcessOddinTxResult = {
  operatorTransactionId?: string;
  errorCode: number;
  errorMessage?: string;
};

export type OddinTicketAmount = {
  amount: number;
  tax: number;
  totalAmount: number;
};

export type OddinTicket = {
  stake: OddinTicketAmount;
  wonAmount: OddinTicketAmount;
  possibleWinAmount: OddinTicketAmount;
  status: string;
};

export type OddinOperationAmount = {
  amount: number;
  tax: number;
  totalAmount: number;
};

export type OddinOperation = {
  token: string;
  userId: string;
  currency: string;
  amount: OddinOperationAmount;
  description: string;
  transactionId: string;
  ticketId: string;
  ticket: OddinTicket;
  transactionType: number;
};
export type OddinDebitOperation = OddinOperation & {
  creditOperatorTransactionId: string;
  creditTransactionId: string;
};

export type OddinCreditOperation = OddinOperation & {
  debitOperatorTransactionId: string;
  debitTransactionId: string;
};

export enum OddinProcessResult {
  OK = 'OK',
  InvalidToken = 'InvalidToken',
  UserAccountError = 'UserAccountError',
  InvalidCurrency = 'InvalidCurrency',
  InsufficientFunds = 'InsufficientFunds',
  AlreadyProcessed = 'AlreadyProcessed',
  OriginalTransactionNotFound = 'OriginalTransactionNotFound',
  LimitExceeded = 'LimitExceeded',
  CustomerError = 'CustomerError',
  InvalidArguments = 'InvalidArguments',
  OtherError = 'OtherError',
}
