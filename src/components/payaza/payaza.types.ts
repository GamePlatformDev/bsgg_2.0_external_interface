
// Request Deposit Type
export interface RequestDeposit {
    merchant_key: string;
    connection_mode: string;
    amount: number;
    currency: string;
    email: string;
    firstName: string;
    lastName:  string;
    phone: string;
    transactionReference: string;
}


export interface DepositStatus {
  service_payload: DepositStatusServicePayload
}

interface DepositStatusServicePayload {
  transaction_reference: String
}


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
  transaction_reference: string;
  merchant_reference: string;
  transaction_status: string;
  amount_received: string;
  initiated_date: string;
  current_status_date: string;
  received_from: ReceivedFrom;
}

interface ReceivedFrom {
  account_name: string;
  account_number: string;
  bank_name: string;
}


