import { BitgoCoin } from '@bsgg/components/bitgo';

export type CoinConsolidationConfig = {
  minimalFunding: number;
  minimalAmount: number;
  defaultFunding: number;
  maximalDust: number;
};

export type CoinConsolidationAddress = {
  address: string;
  coinBalance: number;
  baseCoinBalance: number;
  allowed: boolean;
  funded: boolean;
  coinConsolidated: boolean;
  baseCoinConsolidated: boolean;
};

export enum ConsolidationStatus {
  Pending = 'Pending',
  InProgress = 'InProgress',
  Complete = 'Complete',
  Failed = 'Failed',
}

export enum ConsolidationPhase {
  AddressesFunding = 'AddressesFunding',
  CoinConsolidation = 'CoinConsolidation',
  BaseCoinConsolidation = 'BaseCoinConsolidation',
}

export type ConsolidationItem = {
  id: string;
  status: ConsolidationStatus;
  phase: ConsolidationPhase | null;
  network: string;
  walletId: string;
  coin: BitgoCoin;
  baseCoin: BitgoCoin;
  addresses: CoinConsolidationAddress[];
  config: CoinConsolidationConfig;
  settings: {
    skipBaseCoinConsolidation: boolean;
    funding: number;
  };
  expiresAt: Date;
  txs: { [hash: string]: boolean };
  legacy: boolean;
};

export type StartConsolidationInput = {
  id: string;
  addresses: string[];
  skipBaseCoinConsolidation: boolean;
  funding?: number;
};

export type ConsolidationState = {
  allFunded: boolean;
  allCoinConsolidated: boolean;
  allBaseCoinConsolidated: boolean;
};
