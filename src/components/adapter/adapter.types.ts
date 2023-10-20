import {
  CreditUserInput,
  CreditUserResponse,
  UpdateBalanceInput,
  UpdateBalanceResponse,
  GetUserBalanceInput,
  GetUserBalanceResponse,
  RollbackInput,
  RollbackResponse,
  TransferInput,
  TransferResponse,
} from '../betswap/betswap.types';

export interface GetUserBalanceOriginalInput {
  playerId: string;
  casinogameId: string;
  currency: string;
  bonusTypeId: string;
}

export type CommonErrorResponse = {
  requestId: string;
  success: false;
  error: {
    code: number;
    message: string;
  };
};

export type RegisterUserInput = {
  playerTypeId: string;
  screenName: number;
};

export type RegisterUserResponse = {
  requestId: string;
  screenName: string;
  playerId: string;
  success: true;
};

export type PlayerTokenInput = {
  playerId: string;
};

export type PlayerTokenResponse = {
  requestId: string;
  playerId: string;
  token: string;
  tokenExpiresIn: number;
  tokenExpiresOn: number;
  success: boolean;
};

export type PostrequestValidationInput = {
  body: GetUserBalanceInput | UpdateBalanceInput | CreditUserInput | TransferInput | RollbackInput;
  response:
    | GetUserBalanceResponse
    | UpdateBalanceResponse
    | CreditUserResponse
    | TransferResponse
    | RollbackResponse;
};
