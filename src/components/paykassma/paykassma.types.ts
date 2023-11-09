export interface PaymentCreationRequest {
  language: string;
  currency: string;
  bank: string;
  amount: number;
  label: string;
  redirect_url: string;
  custom_transaction_id: string;
}

export interface BalanceResponse {
  status: string;
  balance?: number;
  message?: string;
}

export interface TransactionStatusRequest {
  custom_transaction_id: string;
}

export interface TransactionStatusResponse {
  status: string;
  message?: string;
}

export interface HashRedirectURLRequest {
  redirect_url: string;
}

export interface HashURLResponse {
  status: string;
  urls?: {
    success_url: {
      order: number;
      url: string;
    }[];
    fail_url: {
      order: number;
      url: string;
    }[];
  };
  message?: string;
}

export interface CurrencyData {
  code: string;
  symbol: string;
}

export interface Wallet {
  type: string;
  currency_code: string;
  order: number;
  logo: string;
  name: string;
  is_manual: boolean;
  uploading_payment_bill: boolean;
}

export interface AvailablePSResponseParams {
  currency_data: CurrencyData[];
  wallets: Wallet[];
}

export interface AvailablePSResponse {
  status: string;
  params: AvailablePSResponseParams;
}

export interface PaymentCreationResponse {
  status: string;
  params: {
    identifier: string;
  };
}

export interface ActivationResponse {
  status: string;
  message?: string;
  code?: number;
  data?: unknown[];
  paginate?: {
    offset: number;
    total: number;
    limit: number;
  };
}

export interface DepositInfoSuccessResponse {
  status: 'ok';
  stockpiling_sum: number;
  lacks_sum: number;
  minimum_deposit: number;
}

export interface DepositInfoFailedResponse {
  status: 'error';
  error_message: string;
}

export type DepositInfoResponse = DepositInfoSuccessResponse | DepositInfoFailedResponse;

interface StringIndexed {
  [key: string]: unknown;
}

export type WithdrawalRequest = StringIndexed & {
  withdrawal_id?: string;
  payment_system: string;
  amount: number;
  currency_code: string;
  label: string;
  is_test: boolean;
  account_number?: string;
  account_name?: string;
  account_email?: string;
  payments_details?: {
    payments_method?: string;
    payments_provider?: string;
  };
  bank_details?: {
    bank_code?: string;
    branch_code?: string;
    bank_code_in_payments_system?: string;
  };
};

export interface WithdrawalResponse {
  status: string;
  message?: string;

  [key: string]: unknown;
}

export interface ConvertedAmount {
  [currency: string]: number;
}

export interface BankDetails {
  bank_code: string | null;
  branch_code: string | null;
}

export interface AdditionalDataItem {
  activated_datetime: string;
  exchanger_identifier: string | null;
  comment: string;
  amount: string;
  currency_code: string;
  wallet_type: string;
  stockpiling_id: number | null;
  transaction_id: string;
  transaction_type: number | null;
  plugin_custom_order_id: string | null;
  withdrawal_id: string | null;
  withdrawal_status: number | null;
  account_number: string;
  account_name: string;
  account_email: string;
  bank_details: BankDetails;
}

export interface PostbackBody {
  signature: string;
  wallet_type: string;
  amount: number;
  currency_code: string;
  label: string;
  converted_amount: ConvertedAmount;
  direction: 'ingoing' | 'outgoing';
  created_datetime: string;
  access_key: string;
  additional_data: AdditionalDataItem[];
}
