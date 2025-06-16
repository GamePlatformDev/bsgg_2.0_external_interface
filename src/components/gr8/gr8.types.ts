import { InternalAxiosRequestConfig } from 'axios';

export type GR8Config = {
  kafkaHost: string;
  kafkaSRHost: string;
  kafkaUsername: string;
  kafkaSRUsername: string;
  kafkaPassword: string;
  kafkaSRPassword: string;
  kafkaTopic: string;
  kafkaClientId: string;
  kafkaBroker1: string;
  kafkaBroker2: string;
  kafkaBroker3: string;
  s2sHost: string;
  s2sClientId: string;
  s2sClientSecret: string;
  s2sGrantType: string;
  s2sOperatorId: string;
  s2sBrand: string;
  crmGateway: string;
};

export type GR8TokenPayload = {
  userId: string;
  currencyCode: string;
};

export interface ExtentedAxiosRequestConfig extends InternalAxiosRequestConfig {
  useAuth?: boolean;
}

export enum GR8ProcessResult {
  OK = 'OK',
  InvalidToken = 'InvalidToken',
  UserAccountError = 'UserAccountError',
  InvalidCurrency = 'InvalidCurrency',
  InsufficientFunds = 'InsufficientFunds',
  AlreadyProcessed = 'AlreadyProcessed',
  OriginalTransactionNotFound = 'OriginalTransactionNotFound',
  TransactionNotFound = 'TransactionNotFound',
  LimitExceeded = 'LimitExceeded',
  CustomerError = 'CustomerError',
  InvalidArguments = 'InvalidArguments',
  OtherError = 'OtherError',
  NoParentId = 'NoParentId',
  RequestInvalid = 'RequestInvalid',
}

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
    betId?: string;
    SportBonusOfferId?: string;
    SportBonusPlayerOfferId?: string;
  };
  // amountBreakdown: {
  //   bonus: number;
  //   cash: number;
  //   locked: number;
  //   retract?: number;
  // };
  amountBreakdown: {
    bonus: string;
    cash: string;
    locked: string;
    retract?: string;
  };
};

class GR8TxResponse {
  balance: number;
  betId: string;
  userId: string;
  currencyCode: string;
  amount: number;
  bonusAmount: number;
  reason: string;
  transactionId: string;
  transactionType: string;
  createdAt?: Date;
  initiatedAt?: Date;
}

export type GR8RpcResponse = {
  result: GR8ProcessResult;
  responsePayload?: ProcessGR8TxResult;
  errorMessage?: string;
};

export type ProcessGR8ErrorResult = {
  code: string;
  message: string;
  origin: string;
};

export type ProcessGR8TxResult = {
  error?: ProcessGR8ErrorResult | null;
  currency: string;
  platform: string;
  id: string;
  type: string;
  initiatedAt: string | undefined;
  createdAt: string | undefined;
  context: {
    product: string;
    reason: string;
    betId?: string;
    parentId?: string;
    SportBonusOfferId?: string;
    SportBonusPlayerOfferId?: string;
  };
  amountBreakdown: {
    bonus: string;
    cash: string;
    locked: string;
    retract?: string;
  };
  balances: {
    sport: {
      sportsbook: {
        [key: string]: {
          cash: string;
          bonus: string;
          locked: string;
          retract?: string;
        };
      };
      main: {
        [key: string]: {
          cash: string;
          bonus: string;
          locked: string;
          retract?: string;
        };
      };
    };
  };
  status: string;
  alreadyProcessed: string | null;
};

export type Gr8GrantBonusInput = {
  webhookId: string;
  activationId: string;
  userId: string;
  currencyCode: string;
  amount: number;
};

export type Gr8VoidBOnusInput = {
  webhookId: string;
  activationId: string;
};
