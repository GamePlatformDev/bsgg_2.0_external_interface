export type BitgoConfig = {
  enterpriseId: string;
  apiKey: string;
  betswapUrl: string;
  bitgoUrl: string;
  depositWallets: BitgoWallet[];
  withdrawWallets: BitgoWallet[];
  enabledCoins: BitgoConfigNetworkCoins[];
  env: 'live' | 'test';
  webhook: boolean;
};

export type BitgoConfigNetworkCoins = {
  network: string;
  coins: BitgoConfigCoin[];
  gasTank?: string;
};

export type BitgoConfigCoin = {
  id: string;
  name: string;
  decimals: number;
  deposit?: boolean;
  withdraw?: boolean;
};

export type BitgoCoin = {
  id: string;
  name: string;
  decimals: number;
  deposit: boolean;
  withdraw: boolean;
};

export type BaseCoin = BitgoCoin & {
  gasTank: boolean;
};

export type BitgoPublicWallet = {
  id: string;
  coin: string;
  network: string;
  rootAddress?: string;
  legacy?: boolean;
};

export type BitgoWallet = BitgoPublicWallet & {
  passphrase: string;
};

export type BitgoNetwork = {
  id: string;
  depositWallet: BitgoWallet | null;
  withdrawWallet: BitgoWallet | null;
  depositWalletsIds: Set<string>;
  coins: { [id: string]: BitgoCoin };
  gasTank: string | null;
};

export type PubicBitgoNetwork = {
  network: string;
  coins: BitgoCoin[];
};

export type BitgoConfigMap = {
  coins: { [id: string]: BitgoCoin };
  wallets: { [id: string]: BitgoWallet };
  networks: { [id: string]: BitgoNetwork };
};

export type CreateAddressInput = {
  label: string;
  network: string;
};

export type BitgoAddressesResponse = {
  coin: string;
  totalAddressCount: number;
  addresses: BitgoAddress[];
  nextBatchPrevId?: string;
};

export type BitgoAddress = {
  id: string;
  address: string;
  chain: string;
  index: number;
  coin: string;
  token?: string;
  wallet: string;
  label: string;
  coinSpecific: {
    redeemScript: string;
    witnessScript: string;
    type: string;
  };
  balance: BitgoCoinBalance;
  memo: string | null;
};

export type BitgoCoinBalance = {
  balanceString: string;
  confirmedBalanceString: string;
  spendableBalanceString: string;
  tokens: { [token: string]: BitgoCoinBalance | undefined };
};

export type PublicCoinBalance = {
  id: string;
  name: string;
  totalBalance: string;
  spendableBalance: string;
};

export type CreateWithdrawalInput = {
  address: string;
  requestId: string;
  network: string;
  coin: string;
  amount: number;
  sequenceId?: string;
};

export type TransferEventBody = {
  hash: string;
  transfer: string;
  coin: string;
  type: string;
  state: string;
  wallet: string;
};

export type BitgoTransferEntry = {
  address: string;
  wallet: string;
  value: number;
  valueString: string;
  token: string;
  label?: string;
  failed?: boolean;
};

export enum BitgoTransferState {
  Signed = 'signed',
  Unconfirmed = 'unconfirmed',
  Confirmed = 'confirmed',
  PendingApproval = 'pendingApproval',
  Removed = 'removed',
  Failed = 'failed',
  Rejected = 'rejected',
}

export type BitgoTransfer = {
  id: string;
  coin: string;
  wallet: string;
  txid: string;
  type: 'receive' | 'send';
  value: number;
  valueString: string;
  baseValueWithoutFees: number;
  baseValueWithoutFeesString: string;
  feeString: string;
  payGoFeeString: string;
  usd: number;
  usdRate: number;
  state: BitgoTransferState;
  sequenceId: string;
  entries: BitgoTransferEntry[];
  label?: string;
};

export enum ProcessTransferResult {
  UnknownWallet = 'UnknownWallet',
  UnsupportedCoin = 'UnsupportedCoin',
  MissingDepositAddress = 'MissingDepositAddress',
  ZeroAmount = 'ZeroAmount',
  UnknownTx = 'UnknownTx',
  Processed = 'Processed',
  InternalTx = 'InternalTx',
}

export type ProcessTransferEntryResponse = {
  label: string;
  code: ProcessTransferResult;
  id?: string;
};

export type ProcessTransferResponse = {
  code: ProcessTransferResult | string;
  type?: 'Deposit' | 'Withdraw' | 'Consolidation' | 'Unknown';
  status?: string;
  entries?: ProcessTransferEntryResponse[];
};

export enum TransactionStatus {
  Pending = 'Pending',
  Confirmed = 'Confirmed',
  Failed = 'Failed',
}

export type TransactionEntry = {
  label: string;
  address: string;
  memo: string | null;
  amount: number;
  usdAmount: number;
};

export type TransactionResponse = {
  id: string;
  txid: string;
  coin: string;
  coinName: string;
  feeCoinName: string;
  wallet: string;
  network: string;
  amount: number;
  usdAmount: number;
  fee: number;
  sequenceId: string;
  status: TransactionStatus;
  entries: TransactionEntry[];
};

export type CheckTransferInput = {
  network: string;
  txid: string;
  coin: string;
  type: 'Deposit' | 'Withdraw';
};

export type SystemInfoResponse = {
  networks: SystemInfoNetwork[];
};

export type SystemInfoNetwork = {
  id: string;
  gasTank: {
    coin: string;
    balance: string;
  };
  deposit: {
    wallet: string | null;
    balance: PublicCoinBalance[];
  };
  withdraw: {
    wallet: string | null;
    balance: PublicCoinBalance[];
  };
  legacy: {
    wallet: string;
    balance: PublicCoinBalance[];
  }[];
};

export type OperationInput = {
  coin: string;
  network: string;
  legacy: boolean;
};

export type OperationInfoResponse = {
  feeEstimate: string;
  feeEstimateUsd: number;
  gasTankBalance: string;
  gasTankBalanceUsd: number;
  walletBalance: string;
  // walletBalanceUsd: number;
};

export type FeeEstimateResponse = {
  baseCoin: string;
  feeEstimate: string;
  feeEstimateUsd: number;
};

export type GetWalletResponse = {
  balanceString: string;
  spendableBalanceString: string;
  confirmedBalanceString: string;
  coinSpecific: {
    rootAddress: string;
    baseAddress: string;
    feeAddress: string;
    minimumFunding: number;
  };
  tokens: { [token: string]: GetWalletToken };
};

export type GetWalletToken = {
  balanceString: string;
  spendableBalanceString: string;
  confirmedBalanceString: string;
  transferCount: number;
};

export type GetFeeResponse = {
  feeEstimate?: string;
  fee: number;
  feeData: {
    lamportsPerSignature: string;
  };
  feePerKb?: number;
  cpfpFeePerKb?: number;
};

export type BitgoRecipient = {
  address: string;
  amount: number;
};
