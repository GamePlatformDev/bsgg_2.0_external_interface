export type CasinoRequest = {
  userId: string;
  game: string;
  gameId: string;
  walletCurrencyCode: string;
  gameCurrencyCode: string;
  finished: boolean;
  actions?: CasinoAction[];
  service?: string;
};

export enum CasinoActionType {
  Bet = 'bet',
  Win = 'win',
  Rollback = 'rollback',
}

export type CasinoAction = {
  action: CasinoActionType;
  amount: number;
  actionId: string;
  originalActionId: string;
  jackpotContribution: number;
  jackpotWin: number;
};

export type CasinoResponse = {
  balance: number;
  gameId: string;
  transactions?: CasinoTransaction[];
};

export type CasinoTransaction = {
  actionId: string;
  txId: string;
  processedAt: string;
  bonusAmount?: number;
};

export type BetswapUserInput = {
  id?: string;
  email?: string;
  address?: string;
};

export type BetswapWalletInput = {
  userId: string;
  currencyCode: string;
};

export type BetswapUser = {
  id: string;
  userName: string;
  email: string | null;
  blockchainAddress: string | null;
};

export type BetswapUserWallet = {
  userId: string;
  currencyCode: string;
  availableBalance: number;
  lockedBalance: number;
  availableBonusBalance: number;
  lockedBonusBalance: number;
  availableBalanceUsd: number;
  lockedBalanceUsd: number;
  availableBonusBalanceUsd: number;
  lockedBonusBalanceUsd: number;
  sportsbookBonusBalance: number;
  sportsbookBonusBalanceUsd: number;
  casinoBonusBalanceUsd: number;
  bitbloxBonusBalanceUsd: number;
};
