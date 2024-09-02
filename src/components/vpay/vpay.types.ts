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
    txn_id: string
    status: string
    txn_final_status: string
    UTR: string
    amount: string
  }
}

export interface RequestCashout {
  account: string;
  amount: string;
  country: string;
  currency: string;
  email: string;
  ip: string;
  midId: string;
  orderId: string;
  callbackUrl: string;
  data: BankDetails;
  paymentMethod: string;
}

interface BankDetails {
  accountName?: string;
  bankAddress?: string;
  bankBranch?: string;
  bankName?: string;
  ifsc?: string;
}
export interface CashOutCallbackBody {
  id: string;
  orderId: string;
  status: string;
  amount: number;
  currency: string;
  hash: string;
}
