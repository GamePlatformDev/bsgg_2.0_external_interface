export type RupeepayConfig = {
  midcode: string;
  midsecret: string;
  payoutMidcode: string;
  payoutMidsecret: string;
  upiMidCode: string;
  upiMidSecret: string;
  netbankingMidCode: string;
  netbankingMidSecret: string;
  sandboxMode: boolean;
  returnUrl: string;
  payinCallbackUrl: string;
  payoutCallbackUrl: string;
  baseURL: string;
  testBaseURL: string;
};

export enum RupeepayCheckoutType {
  HOSTED = 'hosted',
  SEAMLESS = 'seamless',
}

export enum RupeepayPaymentStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  PENDING = 'pending',
  CANCELLED = 'cancelled',
}

export type RupeepayRiskData = {
  user_category: string;
  device_fingerprint?: string;
};

// UPI-specific fields for seamless checkout
export type RupeepayUpiData = {
  vpa_address: string;
};

// Card-specific fields for seamless checkout
export type RupeepayCardData = {
  card_holder_name: string;
  card_number: string;
  card_expiry_month: string;
  card_expiry_year: string;
  cvv: string;
};

// Bank Transfer/Netbanking fields for seamless checkout
export type RupeepayBankData = {
  bank_code: string;
};

export type RupeepayDepositInput = {
  paymentmethod: string;
  checkout_type: RupeepayCheckoutType;
  payby?: string; // mandatory for seamless checkout
  amount: string;
  currency: string;
  country: string;
  merchant_ref_no: string;
  firstname: string;
  lastname: string;
  city: string;
  address: string;
  state: string;
  postcode: string;
  phone: string;
  email: string;
  ipaddress?: string;
  custom_field_1?: string;
  custom_field_2?: string;
  custom_field_3?: string;
  custom_field_4?: string;
  custom_field_5?: string;
  risk_data: RupeepayRiskData;
} & (
  | { checkout_type: RupeepayCheckoutType.HOSTED }
  | { checkout_type: RupeepayCheckoutType.SEAMLESS; payby: 'upi'; upi_data: RupeepayUpiData }
  | { checkout_type: RupeepayCheckoutType.SEAMLESS; payby: 'card'; card_data: RupeepayCardData }
  | {
      checkout_type: RupeepayCheckoutType.SEAMLESS;
      payby: 'netbanking';
      bank_data: RupeepayBankData;
    }
);

export type RupeepayDepositRequestPayload = {
  request_type: string;
  data: RupeepayDepositInput & {
    midcode: string;
    hash: string;
    return_url: string;
    notification_url: string;
  };
};

export type RupeepayDepositResponse = {
  status: string;
  merchant_ref_no: string;
  data: {
    message: string;
    transaction_id: string;
    amount: string;
    checkout_url: string;
    hash: string;
    status: string;
  };
};

export type RupeepayDepositRpcPayload = {
  txId: string;
  status: RupeepayPaymentStatus;
  paymentMethod?: string;
  paymentCurrency?: string;
  amount: string;
  merchantRefNo: string;
  vpa?: string; // VPA/UPI ID used for UPI payments
};

export type RupeepayDepositRpcResponse = {
  code?: number;
  result: string;
  message?: string;
};

export enum RupeepayWithdrawalPaymentMethod {
  NETBANKING = 'NetBanking',
}

export type RupeepayWithdrawalInput = {
  payby: RupeepayWithdrawalPaymentMethod;
  amount: string;
  currency: string;
  country: string;
  merchant_ref_no: string;
  account_holder_name: string;
  account_number: string;
  bank_code: string;
  phone: string;
  email: string;
  // Optional fields
  bank_name?: string; // Required for NetBanking (for India region)
  bank_branch?: string; // Required for NetBanking (for India region)
  bank_address?: string;
  info?: string;
  ipaddress?: string;
  firstname?: string;
  lastname?: string;
  city?: string;
  address?: string;
  postcode?: string;
  state?: string;
  account_type?: string;
  document_id?: string;
  document_type?: string;
  custom_field_1?: string;
  custom_field_2?: string;
  custom_field_3?: string;
  custom_field_4?: string;
  custom_field_5?: string;
};

export type RupeepayWithdrawalRequestPayload = {
  request_type: string;
  data: RupeepayWithdrawalInput & {
    hash: string;
    midcode: string;
    notification_url: string;
  };
};

export type RupeepayWithdrawalResponse = {
  success: boolean;
  midcode: string;
  request_type: string;
  merchant_ref_no: string;
  error: { errorcode: string; errormessage: string }[] | null;
  data: {
    transaction_id: string;
    merchant_ref_no: string;
    amount: number;
    currency: string;
    country: string;
    status: string;
    hash: string;
    payout_type: string;
    message: string;
    transaction_date: string;
    custom_field_1?: string;
    custom_field_2?: string;
    custom_field_3?: string;
    custom_field_4?: string;
    custom_field_5?: string;
  } | null;
};

export type RupeepayWithdrawalCallbackPayload = {
  key: string; // MID code
  payoutid: string; // Payout Transaction id
  reference1: string; // Payout merchant reference ID
  amount: string; // Payout amount
  status: string; // Payout Status: APPROVED, DECLINED, PENDING, IN-PROCESS
  remark: string; // Payout remark message
  hash: string; // Sha256 (key + payoutid + amount (with 2 decimal points) + midsecret)
  payoutby: string; // Batch or Instant
  utrnumber?: string; // The unique transaction reference
};

export type RupeepayWithdrawalRpcPayload = {
  txId: string;
  status: string;
  amount: string;
  merchantRefNo: string;
  message?: string;
  utrNumber?: string;
};

export type RupeepayWithdrawalRpcResponse = {
  code?: number;
  result: string;
  message?: string;
};

export type RupeepayCallbackPayload = {
  sid: string; // Mid code
  txid: string; // Transactiont id
  amount: string; // Transaction amount
  status: string; // Transaction status (APPROVED / DECLINED / PENDING)
  currency: string; // Currency
  Ref1: string; // Custom value (merchant_ref_no)
  message: string; // Response message
  hash: string; // Sha256(midcode+txid+amt+midsecret)
  payby?: string; // NB or UPI or Blank (if we did not get from bank)
  vpa?: string; // VPA/ UPI ID used (if the payment method utilized has UPI)

  // Adding backward compatibility fields
  transaction_id?: string; // Legacy field (same as txid)
  merchant_ref_no?: string; // Legacy field (same as Ref1)
  payment_method?: string; // Legacy field (similar to payby)
  payment_currency?: string; // Legacy field (same as currency)
  customer_email?: string;
  custom_field_1?: string;
  custom_field_2?: string;
  custom_field_3?: string;
  custom_field_4?: string;
  custom_field_5?: string;
};
