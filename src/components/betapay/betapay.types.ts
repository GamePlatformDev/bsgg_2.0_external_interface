// Request Deposit Type
export interface RequestDeposit {
  email: string;
  amount: number;
  currency_code: string;
  order_id: string;
  successUrl: string;
  failUrl: string;
}

export interface CallbackBody {
  transaction_id: number;
  order_id: string;
  amount: string;
  currency_code: string;
  status: string;
  error_code: string;
  error_message: string;
}

export interface TransactionStatusBody {
  status: {
    code: number;
    type: string;
    message: string;
  };
  data: TransactionData[];
}

interface TransactionData {
  id: number;
  status: string;
  phone: string;
  bank: string;
  card_mask: null | string;
  amount: string;
  amount_available: string;
  amount_terminal: string;
  amount_hold: string;
  amount_rolling: string;
  currency: string;
  error_code: string;
  error_message: string;
  status_url: string;
}
