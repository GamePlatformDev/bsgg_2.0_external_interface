// User Type
export interface User {
  merchant_user_id: string;
  phone?: string;
}

// Product Type
export interface Product {
  mcc: number;
  category: string;
  merchant_code: string;
  description: string;
}

// Visual Info Type
export interface VisualInfo {
  merchant_name: string;
}

// Request Cashout v1 Type
export interface RequestCashoutV1 {
  amount: string;
  currency: string;
  country: string;
  merchant_cashout_id: string;
  callback_url: string;
  user: User;
}

// Request Cashout v2 Type
export interface RequestCashoutV2 {
  amount: number;
  currency: string;
  country: string;
  merchant_cashout_id: string;
  callback_url: string;
  user: User;
  visual_info: VisualInfo;
}

// Get Deposit Status Type
export interface GetDepositStatus {
  deposit_external_id: string;
}

// Get Cashout v1 Status Type
export interface GetCashoutV1Status {
  cashout_id: number;
}

// Get Cashout v2 Status Type
export interface GetCashoutV2Status {
  cashout_external_id: string;
}

// Reporting API Type
export interface ReportingAPI {
  createdFrom: string;
  createdTo: string;
  status: string;
  country: string;
  size: number;
  page: number;
}

// New Version
export type AstropayConfig = {
  apiKey: string;
  secretKey: string;
  baseUrl: string;
  apiUrl: string;
  mcc: string;
  merchantCode: string;
  merchantName: string;
};

export enum AstropayRequestStatus {
  PENDING = 'PENDING',
  CANCELLED = 'CANCELLED',
  APPROVED = 'APPROVED',
}

export type AstropayDepositRequestInput = {
  id: string;
  userId: string;
  amount: number;
  currencyCode: string;
  country: string;
  redirectUrl: string;
};

export type AstropayDepositRequestApiResponse = {
  merchant_deposit_id: string;
  deposit_external_id: string;
  status: AstropayRequestStatus;
  url: string;
  type: string;
};

export type AstropayDepositRequestResponse = {
  id: string;
  txId: string;
  status: AstropayRequestStatus;
  url: string;
  type: string;
};

export type AstropayWithdrawRequestInput = {
  id: string;
  userId: string;
  amount: number;
  currencyCode: string;
  country: string;
  phone: string;
};

export type AstropayWithdrawRequestApiResponse = {
  cashout_id: number;
  merchant_cashout_id: string;
  status: AstropayRequestStatus;
  user_id?: string;
};

export type AstropayWithdrawRequestResponse = {
  id: string;
  txId: number;
  status: AstropayRequestStatus;
  userId?: string;
};

export type AstropayDepositRequestPayload = {
  deposit_external_id: string;
  merchant_deposit_id: string;
  deposit_user_id: string;
  merchant_user_id: string;
  status: AstropayRequestStatus;
  end_status_date: Date;
};

export type AstropayDepositRequestRpcPayload = {
  id: string;
  txId: string;
  userId: string;
  status: AstropayRequestStatus;
  endStatusDate: Date;
};

export type AstropayWithdrawRequestPayload = {
  merchant_cashout_id: string;
  cashout_user_id?: string;
  status: AstropayRequestStatus;
  end_status_date: Date;
  cashout_id: number;
};

export type AstropayWithdrawRequestRpcPayload = {
  id: string;
  txId: number;
  status: AstropayRequestStatus;
  endStatusDate: Date;
};

export type AstropayRpcResponse = {
  code: number;
  result: AstropayProcessResult;
  message?: string;
};

export enum AstropayProcessResult {
  Success = 'Success',
  AlreadyProcessed = 'AlreadyProcessed',
  OriginalTxNotFound = 'OriginalTxNotFound',
  UnknownError = 'UnknownError',
}
