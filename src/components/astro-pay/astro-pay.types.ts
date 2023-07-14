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

// Request Deposit Type
export interface RequestDeposit {
  amount: number;
  currency: string;
  country: string;
  merchant_deposit_id: string;
  callback_url: string;
  user: User;
  product: Product;
  visual_info: VisualInfo;
}

// Request Cashout v1 Type
export interface RequestCashoutV1 {
  amount: number;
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
  cashout_id: string;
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

// Balance by API Type
export interface BalanceByAPI {
  apiKey: string;
}

export interface TransactionCallbackBody {
  deposit_external_id: string;
  merchant_deposit_id: string;
  deposit_user_id?: string;
  merchant_user_id: string;
  status: string;
  end_status_date: string;
}

export interface CashOutCallbackBody {
  merchant_cashout_id: string;
  cashout_user_id: string;
  status?: string;
  end_status_date: string;
  cashout_id: string;
}
