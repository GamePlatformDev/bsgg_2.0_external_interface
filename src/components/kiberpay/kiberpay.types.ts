// Request Deposit Type
export interface RequestDeposit {
  merchant_uid?: string; // Optional
  customer_uid: string; // Required
  customer_acc?: string; // Optional
  amount?: number; // Optional, Integer accuracy two decimals (float)
  currency: number; // Required, Currency amount in ISO 4217 format
  pay_types?: string[]; // Optional, Range of available deposit options: [P2P, FPS, QR]
  qr_bank?: string; // Optional, Only for QR, Bank QR code selection
  traffic_type?: string; // Optional, Customer traffic type, Possible FT or TR field values
  callback_url?: string; // Optional, A callback URL with updated order parameters
}

export interface RequestDepositStatus {
  request_uid: string; // Required, Order ID in KP API
}
export interface RequestCashout {
  merchant_uid?: string; // Optional, Merchant transaction ID
  amount: number; // Required, Withdrawal amount (IEEE 754 format with two decimals accuracy)
  pan?: string; // Optional, Card number (16 digits without spaces)
  phone?: string; // Optional, Phone number (10 digits without a code)
  bank_name?: string; // Optional, Bank name
  currency: number; // Required, Transaction currency amount in ISO 4217 digital format
  callback_url?: string; // Optional, URL callback with updated order status
}

export interface RequestCashoutStatus {
  uuid: string;
}

export interface CashOutCallbackBody {
  time_created: string;
  request_uid: string;
  merchant_uid: string;
  amount: number;
  fee?: number;
  pan?: string;
  phone?: string;
  currency: string;
  callback_url: string;
  payment_method: string;
  status: string;
  time_status: string;
  comments?: string;
  success_url?: string;
  fail_url?: string;
  return_url?: string;
}

export interface CallbackBody {
  time_created: string;
  request_uid: string;
  merchant_uid: string;
  customer_uid: string;
  amount: number;
  cus_amount: number;
  currency: number;
  status: string;
  time_status: string;
  cus_url: string;
  callback_url: string;
  refill_amount: number;
  rate: number;
  fee: number;
  payment_method: string;
  payments: Payment[];
}

interface Payment {
  id: string;
  date: string;
  amount: number;
  pan: string;
}
