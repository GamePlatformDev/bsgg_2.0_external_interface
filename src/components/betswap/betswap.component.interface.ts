import { CasinoRequest, CasinoResponse } from './betswap.types';

export interface BetswapComponentInterface {
  processCasinoRequest(request: CasinoRequest): Promise<CasinoResponse>;
}
