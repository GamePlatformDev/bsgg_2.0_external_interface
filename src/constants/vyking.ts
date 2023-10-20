export type VykingTransactionTypes =
  | 'casinoWin'
  | 'casinoBet'
  | 'refund'
  | 'casinoWinRollback'
  | 'casinoBetRollback';

export const VykingTransactionTypesMap = {
  casinoWin: 'CasinoWin',
  casinoBet: 'CasinoBet',
  refund: 'CasinoRefund',
  casinoWinRollback: 'CasinoWinRollback',
  casinoBetRollback: 'CasinoBetRollback',
};

export const VykingActionTypes = {
  debit: 'Debit',
  credit: 'Credit',
};
