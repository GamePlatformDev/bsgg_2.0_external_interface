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

export interface BitbloxCreateTokenInput {
  userId: string;
  email: string;
}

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
