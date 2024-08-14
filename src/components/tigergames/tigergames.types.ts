import { BetswapComponent } from '@bsgg/components/betswap';
import { Logger } from '@bsgg/lib/logger';
import { AxiosInstance } from 'axios';

export interface TigerGamesComponentConfig {
  secretKey: string;
  casinoId: string;
  cmsToken: string;
  baseUrl: string;
}

export interface TigerGamesComponentInterface {
  // logger: Logger;
  // secretKey: string;
  // casinoId: string;
  // betswap: BetswapComponent;
  // cmsClient: AxiosInstance;
  // tigerGamesClient: AxiosInstance;
  // cmsCache: { version: number | null; exp: number };
}

export interface TigerGamesErrorBody {
  code?: number;
  message?: string;
  description?: string;
}

export { RpcError } from '@bsgg/components/common/rabbitmq';
export { Logger } from '@bsgg/lib/logger';
