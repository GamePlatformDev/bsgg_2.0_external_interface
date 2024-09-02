// Request Deposit Type
export interface RequestDeposit {
  amount: number;
  currency: string;
  webhook: string;
  country: string;
  email_id: string;
}

export interface CallbackBody {
  status: string;
  message: string;
  data: {
    order_id: string
    txn_order_id: string
    status: string
    txn_status: string
    txn_amount: string
  }
}

export interface RequestCashout {
  merchant_id: string;
  ac_no: string;
  ac_holder_name: string;
  ifsc: string;
  amount: string;
  mobile_no: string;
  webhook_url: string;
}

export interface CashOutCallbackBody {
  status: string;
  message: string;
  data: {
    statuscode: string;
    paymentStatus: string;
    orderId: string;
    txnId: string;
    wallet_total_balance: number;
    wallet_remaning_balance: number;
  }
}
