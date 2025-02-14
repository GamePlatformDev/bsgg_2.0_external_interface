import { BetswapComponent } from '@bsgg/components/betswap';
import { Logger } from '@bsgg/lib/logger';
import { AxiosInstance } from 'axios';

export interface AleaGamesComponentConfig {
  baseUrl: string;
  playUrl: string;
  secretKey: string;
  casinoId: string;
  environmentId: number;
  bearerToken: string;
}

export interface AleaGamesComponentInterface {
  // logger: Logger;
  // secretKey: string;
  // casinoId: string;
  // betswap: BetswapComponent;
  // cmsClient: AxiosInstance;
  // tigerGamesClient: AxiosInstance;
  // cmsCache: { version: number | null; exp: number };
}

export interface AleaGamesErrorBody {
  code?: number;
  message?: string;
  description?: string;
}

export interface AleaGamesSoftware {
  id: string;
  name: string;
}

export interface AleaGamesGameResult {
  id: string;
  name: string;
  software: AleaGamesSoftware;
  type: string;
  status: string;
  genre: string;
  jackpot: string;
  freeSpinsCurrencies: string[];
  ratio: number;
  rtp: number;
  volatility: string;
  minBet: number;
  maxBet: number;
  maxExposure: number;
  maxWinMultiplier: number;
  lines: number;
  hitFrequency: number;
  buyFeature: boolean;
  releaseDate: string;
  features: string;
  assetsLink: string;
  thumbnailLinks: Record<string, string>;
  demoAvailable: boolean;
}

export interface AleaGamesPageInfo {
  number: number;
  size: number;
  totalPages: number;
  totalElements: number;
}

export interface AleaGamesAvailableResponse {
  data: {
    gamesAvailable: {
      page: AleaGamesPageInfo;
      results: AleaGamesGameResult[];
    };
  };
}

export interface AleaGamesReadyResponse {
  data: {
    gamesReady: {
      page: AleaGamesPageInfo;
      results: AleaGamesGameResult[];
    };
  };
}

export interface AleaGamesError {
  message: string;
  status: number;
}

export interface AleaGamesAuthenticateResponse {
  country: string;
  currency: string;
  casinoPlayerId: string;
  isTest?: boolean;
}

export interface AleaGamesAuthenticateErrorResponse {
  status: string;
  code: string;
  message: string;
}

export interface AleaGamesBalanceResponse {
  realBalance: number;
  bonusBalance: number;
}

export interface AleaGamesBalanceError {
  status: string;
  code: string;
  message: string;
}

export interface AleaGamesTransactionRequest {
  id: string;
  integratorTransactionId: string;
  type: 'BET' | 'WIN' | 'BET_WIN' | 'ROLLBACK' | 'PROMO_PAYOUT';
  promoType?: string;
  requestedAt: string;
  game: { id: number };
  software: { id: number };
  integrator: { id: number };
  player: { id: string; casinoPlayerId: string };
  currency: string;
  casinoSessionId: string;
  round: { id: string; integratorRoundId: string; status: 'IN_PROGRESS' | 'COMPLETED' };
  amount: number;
  bet?: {
    amount: number;
  };
  win?: {
    amount: number;
  };
  transaction?: {
    id: string;
  };
}

export interface AleaGamesTransactionResponse {
  id?: string;
  realBalance: number;
  bonusBalance: number;
  realAmount: number;
  bonusAmount: number;
  isAlreadyProcessed?: boolean;
  isNotFound?: boolean;
  bet?: {
    realAmount: number;
    bonusAmount: number;
  };
  win?: {
    realAmount: number;
    bonusAmount: number;
  };
}

export interface AleaGamesTransactionErrorResponse {
  status: string;
  code: string;
  message: string;
}

interface AleaGamesErrorDetails {
  code: number;
  message: string;
  original: string;
  description: string;
}

export interface AleaGamesErrorGeneral {
  details: AleaGamesErrorDetails;
}

export { RpcError } from '@bsgg/components/common/rabbitmq';
export { Logger } from '@bsgg/lib/logger';
