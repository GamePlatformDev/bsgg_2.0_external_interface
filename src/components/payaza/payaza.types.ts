
// Request Deposit Type
export interface RequestDeposit {
  service_payload: depositServicePayload
}

interface depositServicePayload {
  first_name: string;
  last_name: string;
  email_address: string;
  phone_number: string;
  amount: number;
  transaction_reference: string;
  currency: string;
  description: string;
  card: CardDetails;
  callback_url: string;
}

interface CardDetails {
  expiryMonth: string;
  expiryYear: string;
  securityCode: string;
  cardNumber: string;
}

export interface DepositStatus {
  service_payload: DepositStatusServicePayload
}

interface DepositStatusServicePayload {
  transaction_reference: String
}


// Request Cashout Type
export interface RequestCashout {
  transaction_type: string;
  service_payload: withdrawalServicePayload
}

export interface withdrawalServicePayload {
    payout_amount: number
    transaction_pin: string
    account_reference: string
    currency: string
    payout_beneficiaries: PayoutBeneficiary[]
}

export interface PayoutBeneficiary {
  credit_amount:         number
  account_number:        string
  account_name:          string
  bank_code:             string
  narration:             string
  transaction_reference: string
  sender:                Sender
}

export interface Sender {
    sender_name:         string
    sender_id?:          string
    sender_phone_number: string
    sender_address:      string
}

// Get Deposit Status Type
export interface GetDepositStatus {
  deposit_external_id: string;
}

// Reporting API Type
export interface ReportingAPI {
  createdFrom: string;
  createdTo: string;
  status: string;
  country: string;
  size: number;
  page: number;
}

// Balance by API Type
export interface BalanceByAPI {
  apiKey: string;
}

export interface TransactionCallbackBody {
  deposit_external_id: string;
  merchant_deposit_id: string;
  deposit_user_id?: string;
  merchant_user_id: string;
  status: string;
  end_status_date: string;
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

interface AccountEnquiryResponse {
  message: string;
  status: boolean;
  data: AccountData[];
}

interface AccountData {
  id: number;
  accountName: string;
  payazaAccountReference: string;
  status: string;
  accountBalance: number;
  businessId: number;
  currency: string;
  country: string;
  organizationName: string;
  productCode: string;
  productNumber: string;
  postNoCredit: boolean;
  postNoDebit: boolean;
  originatorName: string | null;
  pauseTransactions: boolean | null;
  hasVirtualAccounts: boolean;
  holdTransactionAtLowBalance: boolean;
  virtualAccounts: VirtualAccount[];
}

interface VirtualAccount {
  accountNumber: string;
  accountName: string;
  bankCode: string;
  bankId: number;
}

