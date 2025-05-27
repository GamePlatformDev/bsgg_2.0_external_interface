// Request Deposit Type
export interface RequestDeposit {
  MerchantTransactionID: string;
  Amount: string;
  Currency: string;
  Ptoken: string;
  firstname: string;
  lastname: string;
  Address: string;
  City: string;
  Zip: string;
  State: string;
  PhoneNumber: string;
  Email: string;
  Market: string;
  locale: string;
  ip: string;
  redirectSuccessUrl: string;
}

export interface CallbackBody {
  // Core transaction details
  status: string;
  merchant_order: string;
  client_orderid: string;
  orderid: string;
  type: string;
  amount: string;
  currency: string;
  descriptor: string;

  // Error details (only present if status is not approved)
  error_code?: string;
  error_message?: string;

  // Customer details
  name?: string;
  email?: string;
  country?: string;
  state?: string;
  city?: string;
  zip_code?: string;
  address1?: string;
  phone?: string;

  // Card details
  'last-four-digits'?: string;
  bin?: string;
  'card-type'?: string;
  'card-exp-month'?: string;
  'card-exp-year'?: string;
  'bank-name'?: string;
  'card-hash-id'?: string;
  'card-country-alpha-three-code'?: string;

  // Transaction details
  'approval-code'?: string;
  'processor-rrn'?: string;
  'processor-tx-id'?: string;
  'serial-number'?: string;
  'transaction-date'?: string;

  // Additional data
  merchantdata?: string;
  'initial-amount'?: string;

  // Security
  control: string;
}

export interface LoginResponse {
  Result: string;
  PaymentAuthCode: string;
}

export interface PayneteasyResponse {
  'paynet-order-id'?: string;
  'merchant-order-id'?: string;
  'serial-number'?: string;
  'error-message'?: string;
  'error-code'?: string;
  'redirect-url'?: string;
}
