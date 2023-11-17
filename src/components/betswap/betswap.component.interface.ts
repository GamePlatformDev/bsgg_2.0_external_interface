import {
  CasinoRequest,
  CasinoResponse,
  GetUserBalanceInput,
  GetUserBalanceResponse,
  TransferInput,
  TransferResponse,
  UpdateBalanceInput,
  UpdateBalanceResponse,
} from './betswap.types';

export interface BetswapComponentInterface {
  getUserBalance(input: GetUserBalanceInput): Promise<GetUserBalanceResponse>;

  debitUser(input: UpdateBalanceInput): Promise<UpdateBalanceResponse>;

  creditUser(input: UpdateBalanceInput): Promise<UpdateBalanceResponse>;

  transfer(input: TransferInput): Promise<TransferResponse>;

  processCasinoRequest(request: CasinoRequest): Promise<CasinoResponse>;
}
