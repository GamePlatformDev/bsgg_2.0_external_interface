export type GR8TokenPayload = {
  userId: string;
  currencyCode: string;
};

export type GR8GetBalanceInput = {
  playerId: string;
};

export type GR8GetTransactionParams = {
  playerId: string;
  transactionId: string;
};

export type GR8PerformTransactionParams = {
  playerId: string;
};

export type GR8PerformTransactionBody = {
  currency: string;
  platform: string;
  id: string;
  type: string; // "deposit", "withdrawal", "rollback", "award", "release", "retract"
  initiatedAt: string;
  createdAt: string;
  context: {
    product: string;
    reason: string;
    correlationId: string;
  };
  amountBreakdown: {
    bonus: number;
    cash: number;
    locked: number;
  };
};
