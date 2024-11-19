import {
  CoinConsolidationConfig,
  ConsolidationPhase,
  ConsolidationStatus,
} from './consolidation.types';

export const ConsolidationConfig: {
  [network: string]: { [coin: string]: CoinConsolidationConfig };
} = {
  TRON: {
    trx: {
      minimalFunding: 0,
      minimalAmount: 0,
      defaultFunding: 0,
      maximalDust: 0,
    },
    'trx:usdt': {
      minimalFunding: 0,
      defaultFunding: 0,
      minimalAmount: 0,
      maximalDust: 0,
    },
    'trx:usdc': {
      minimalFunding: 0,
      defaultFunding: 0,
      minimalAmount: 0,
      maximalDust: 0,
    },
  },
};

export const ConsolidationStatusDesc: { [status: string]: string } = {
  [ConsolidationStatus.Pending]: 'Consolidation not started',
  [ConsolidationStatus.InProgress]: 'Consolidation in progress',
  [ConsolidationStatus.Complete]: 'Consolidation complete',
  [ConsolidationStatus.Failed]: 'Consolidation failed',
};
export const ConsolidationPhaseDesc: { [phase: string]: string } = {
  [ConsolidationPhase.AddressesFunding]: 'Funding consolidating addresses',
  [ConsolidationPhase.CoinConsolidation]: 'Consolidating target coin',
  [ConsolidationPhase.BaseCoinConsolidation]: 'Consolidating base coin',
};

export const CoinTxSettings: { [coin: string]: { batchTx: boolean } | undefined } = {
  TRX: { batchTx: false },
};
