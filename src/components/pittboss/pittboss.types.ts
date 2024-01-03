// Request Deposit Type
export interface RequestDeposit {
  orderNo: number; // Order number
  paymentMethod: string; // Payment Method
  paymentMethodType?: string; // Optional, extra parameter for sub payment method
  currency: string; // Currency
  orderAmount: number; // Order amount
  productName: string; // Product name
  trafficType: string; // Traffic type
  callbackUrl: string; // Callback URL
  redirectUrl: string; // Return URL
  ipAddress: string; // IP Address
  logoUrl?: string; // Optional, can replace system logo on payment page
  userAgent?: string; // Optional, User Agent
  source: string; // Source
  clientFirstName: string; // Client First Name
  clientLastName: string; // Client Last Name
  clientEmail: string; // Client Email
  clientPhone: string; // Client Phone
  clientAddress1?: string; // Optional, Client Address 1
  clientCity?: string; // Optional, Client City
  clientPostcode?: string; // Optional, Client Post code
  clientState?: string; // Optional, Client State
  clientCountry?: string; // Optional, Client Country
  clientBirthDay?: string; // Optional, must be a valid date in format Y-m-d
  shipFirstName?: string; // Optional, Ship First Name
  shipLastName?: string; // Optional, Ship Last Name
  shipEmail?: string; // Optional, Ship Email
  shipPhone?: string; // Optional, Ship Phone
  shipAddress1?: string; // Optional, Ship Address
  shipCity?: string; // Optional, Ship City
  shipPostcode?: string; // Optional, Ship Post code
  shipState?: string; // Optional, Ship State
  shipCountry?: string; // Optional, Ship Country
  clientAccountNumber?: string; // Optional, Payer bank account number
  bankAccountName?: string; // Optional, must be at least 2 characters
  bankName?: string; // Optional, Name of Bank
  bankCity?: string; // Optional, Bank city
  bankCode?: string; // Optional, Bank code
  bankProvince?: string; // Optional, Bank province
}

export interface RequestDepositStatus {
  transaction_no: string;
  serial: string;
}

export interface DepositStatus {
  service_payload: DepositStatusServicePayload;
}

interface DepositStatusServicePayload {
  transaction_reference: string;
}

export interface RequestCashout {
  payout_payment_method:
    | 'ALIPAY'
    | 'BANKTRANSFER'
    | 'CRYPTO'
    | 'P2P'
    | 'UPI'
    | 'NETBANKING'
    | 'QRPAYMENT'
    | 'INSTANT_BANKTRANSFER';
  amount: number;
  currency: string;
  crypto_network?: string; // optional
  crypto_network_address?: string; // optional
  bank_code: string;
  bank_name: string;
  bank_branch_name: string;
  bank_province?: string; // optional
  bank_city?: string; // optional
  bank_account_type?: string; // optional
  bank_account_name?: string; // optional
  bank_account_number?: string; // optional
  bank_union_number?: string; // optional
  iban_number?: string; // optional
  swift_code?: string; // optional
  ifsc_code?: string; // optional
  aba_number?: string; // optional
  sort_code?: string; // optional
  note?: string; // optional
  clientAddress1?: string; // optional
  clientPostcode?: string; // optional
  clientEmail?: string; // Valid email validation needed at runtime
  clientCountry?: string; // optional
  clientPhone?: string; // optional
  ip_address?: string; // Valid IP address validation needed at runtime
  callback_url: string;
  reference?: string; // optional
  transfer_mode?: string; // optional
  virtualPaymentAddress?: string; // optional
}

export interface RequestCashoutStatus {
  uuid: string;
}

export interface RequestBankOptions {
  paymentMethod: string;
  currency: string;
  type: string;
}

export interface CashOutCallbackBody {
  transaction_reference: string;
  transaction_status: string;
  transaction_fee: number;
  amount_received: number;
  sent_to: AccountDetails;
  initiated_date: string;
  current_status_date: string;
}

interface AccountDetails {
  account_name: string;
  account_number: string;
  bank_name: string;
}

export interface TransactionCallbackBody {
  code: string;
  sign: string;
  amount: string;
  expected_amount: string;
  payment_method: string;
  serial: string;
  status: string;
  orderNo: string;
  currency: string;
}
