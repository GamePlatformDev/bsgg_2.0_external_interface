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

interface TransactionHistory {
  TrxLogTypeName: string;
  TrxLogDatetime: string;
}

export interface CallbackBody {
  Result: number;
  CurrentStatus: string;
  CurrentStatusTime: string;
  History: TransactionHistory[];
  Response: string;
  PaymentID: number;
  Amount: string;
  Currency: string;
  Company: string;
  Descriptor: string;
  'Depositor Name': string;
  IBAN: string;
  'IBAN Holder Name': string;
  'Bank Issuer': string;
  'Reference Number': string;
  Signature: string;
}

export interface LoginResponse {
  Result: string;
  PaymentAuthCode: string;
}
