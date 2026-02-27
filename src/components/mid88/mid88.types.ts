// Request Deposit Type
export interface RequestDeposit {
  amount: number;
  currency: string;
  callbackUrl: string;
  country: string;
  email: string;
  ip: string;
  method: string;
  returnUrl: string;
  orderId: string;
  map: UserDetails;
}

interface UserDetails {
  lastName: string;
  mobileNumber: string;
  name: string;
}

export interface CallbackBody {
  id: string;
  orderId: string;
  status: string;
  amount: number;
  currency: string;
  hash: string;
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
