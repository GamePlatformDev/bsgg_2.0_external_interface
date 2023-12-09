export type BitgoConfig = {
  apiKey: string;
  betswapUrl: string;
  bitgoUrl: string;
  depositWallets: BitgoWallet[];
  withdrawWallets: BitgoWallet[];
  enabledCoins: BitgoConfigNetworkCoins[];
};

export type BitgoConfigNetworkCoins = {
  network: string;
  coins: BitgoConfigCoin[];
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

export type BitgoWallet = {
  id: string;
  passphrase: string;
  coin: string;
  network: string;
};

export type BitgoNetwork = {
  id: string;
  depositWallet: BitgoWallet | null;
  withdrawWallet: BitgoWallet | null;
  coins: { [id: string]: BitgoCoin };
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

export interface CreateAddressResponse {
  id: string;
  address: string;
  chain: string;
  index: number;
  coin: string;
  wallet: string;
  label: string;
  coinSpecific: {
    redeemScript: string;
    witnessScript: string;
  };
}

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
  failed: boolean;
};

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
  usd: number;
  usdRate: number;
  state: string;
  sequenceId: string;
  entries: BitgoTransferEntry[];
};

export type TransactionResponse = {
  id: string;
  txid: string;
  coin: string;
  wallet: string;
  network: string;
  address?: string;
  amount: number;
  usdAmount: number;
  sequenceId: string;
};

export type ProcessResult = {
  code: string;
  id: string;
};
