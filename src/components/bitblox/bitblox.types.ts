export interface BitbloxUserResponse {
  id: string;
  cmd: string;
  data: {
    id: string;
    username: string;
    email: string;
    balance: number;
  };
}

export type BitbloxUser = {
  id: string;
  userName: string;
  email: string;
};

export type BitbloxCreateTokenInput = {
  userId: string;
  currencyCode: string;
};

export type UserWallet = {
  userId: string;
  currencyCode: string;
  availableBalance: number;
  lockedBalance: number;
  availableBonusBalance: number;
  lockedBonusBalance: number;
};

export type UserWallets = {
  availableBalanceUsd: string;
};

export interface BitbloxUpdateTransactionInput {
  userId: string;
  contestId: string;
  entryId: string;
  type: 'add' | 'refund' | 'payout' | 'loss';
  amount: number;
  description: string;
  assetType: string;
}

export interface BitbloxUpdateTransactionResponse {
  cmd: string;
  id: string;
  data: {
    id: number;
  };
}
