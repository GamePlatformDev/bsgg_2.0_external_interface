// Request Deposit Type
export interface RequestDeposit {
  product: string;
  amount: number;
  currency: string;
  redirectSuccessUrl: string;
  redirectFailUrl: string;
  callback_url: string;
  customer: {
    first_name: string;
    last_name: string;
    id: string;
  };
}

export interface CallbackBody {
  token: string;
  type: string;
  status: string;
  extraReturnParam: string;
  orderNumber: string;
  amount: number;
  currency: string;
  gatewayAmount: number;
  gatewayCurrency: string;
  gatewayDetails: Record<string, unknown>;
  parent_token: string;
  walletToken: string;
  declinationReason: string;
  customer_ip: string;
  signature: string;
}

export interface RequestCashout {
  product: string;
  amount: number;
  currency: string;
  redirectSuccessUrl: string;
  redirectFailUrl: string;
  callback_url: string;
  customer: {
    pix_key: string;
  };
}

export interface CashOutCallbackBody {
  token: string;
  type: string;
  status: string;
  extraReturnParam: string;
  orderNumber: string;
  amount: number;
  currency: string;
  gatewayAmount: number;
  gatewayCurrency: string;
  gatewayDetails: Record<string, unknown>;
  parent_token: string;
  walletToken: string;
  declinationReason: string;
  customer_ip: string;
  signature: string;
}

export interface SignatureVerificationCallbackBody {
  token: string;
  type: string;
  status: string;
  extraReturnParam: string;
  orderNumber: string;
  sanitizedMask: string;
  amount: string;
  currency: string;
  gatewayAmount: string;
  gatewayCurrency: string;
}
