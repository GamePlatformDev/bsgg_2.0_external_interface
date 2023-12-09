import { CasinoRequest, CasinoResponse } from './betswap.types';

export interface BetswapComponentInterface {
  processCasinoRequest(request: CasinoRequest): Promise<CasinoResponse>;
  processBitgoDeposit(data: unknown): Promise<unknown>;
  processBitgoWithdrawal(data: unknown): Promise<unknown>;
}
