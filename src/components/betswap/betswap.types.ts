export type CasinoRequest = {
  userId: string;
  game: string;
  gameId: string;
  walletCurrencyCode: string;
  gameCurrencyCode: string;
  finished: boolean;
  actions?: CasinoAction[];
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
