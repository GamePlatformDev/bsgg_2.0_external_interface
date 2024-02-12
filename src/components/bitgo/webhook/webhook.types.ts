export enum BitgoWebhookType {
  TxRequest = 'txRequest',
  TxRequestTransaction = 'txRequestTransaction',
  Transfer = 'transfer',
  Transaction = 'transaction',
  PendingApproval = 'pendingapproval',
  AddressConfirmation = 'address_confirmation',
  LowFee = 'lowFee',
}

export type BitgoWebhook = {
  id: string;
  label: string;
  created: Date;
  coin: string;
  type: BitgoWebhookType;
  url: string;
  version: number;
  numConfirmations: number;
  state: 'active' | 'suspended';
  lastAttempt?: Date;
  failingSince?: Date;
  successiveFailedAttempts: number;
  walletId: string;
  allowBlockedHosts: boolean;
  allToken: boolean;
  txRequestStates: string[];
  txRequestTransactionStates: string[];
};

export type BitgoWebhooksResponse = {
  webhooks: BitgoWebhook[];
};

export type WebhookPayload = {
  url: string;
  type: BitgoWebhookType;
  numConfirmations: number;
  listenFailureStatuses: boolean;
  allToken: boolean;
};
