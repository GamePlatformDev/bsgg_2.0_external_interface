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

export interface BitbloxUpdateTransactionInput {
  userId: string;
  contestId: string;
  entryId: string;
  type: 'add' | 'refund' | 'payout' | 'loss';
  amount: number;
  description: string;
}

export interface BitbloxUpdateTransactionResponse {
  cmd: string;
  id: string;
  body: {
    id: string;
  };
}
