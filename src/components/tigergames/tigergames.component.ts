import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosError, AxiosInstance } from 'axios';

import { RpcComponent } from '../common/rpc';
import {
  TigerGamesComponentConfig,
  TigerGamesComponentInterface,
  TigerGamesErrorBody,
} from './tigergames.types';

export class TigerGamesComponent implements TigerGamesComponentInterface {
  private readonly logger: Logger;
  private readonly secretKey: string;
  private readonly casinoId: string;
  private readonly betswap: BetswapComponent;
  private readonly tigerGamesClient: AxiosInstance;

  private cmsCache: { version: number | null; exp: number } = { version: null, exp: 0 };

  constructor(config: TigerGamesComponentConfig, betswap: BetswapComponent, rpc: RpcComponent) {
    this.logger = new Logger('TigerGamesAdapter');
    this.betswap = betswap;

    this.logger.info('TigerGamesComponent created');

    this.secretKey = config.secretKey;
    this.casinoId = config.casinoId;

    this.tigerGamesClient = axios.create({
      baseURL: config.baseUrl,
    });

    const axiosErrorMiddleware = (error: AxiosError) => {
      const { response } = error as AxiosError<{ message: string }>;
      const message = response?.data?.message ?? response?.statusText ?? error.message;
      const err = new Error(`${response?.status}: ${message}`);
      return Promise.reject(err);
    };

    const tigerGamesErrorMiddleware = (error: AxiosError) => {
      const { response } = error as AxiosError<TigerGamesErrorBody>;
      const { data, statusText } = response ?? {};
      this.logger.error(`TigerGames error`, data);
      const message = data?.message ?? statusText ?? error.message;
      const code = data?.code ?? 500;
      const description = data?.description ?? '';
      const tigerGamesError = new Error(message);
      if (!tigerGamesError) {
        this.logger.warn(`Unhandled tigergames error: ${message}: ${JSON.stringify(data ?? {})}`);
      }
      throw new RpcError(tigerGamesError?.message ?? message, { code, message, description });
    };

    this.tigerGamesClient.interceptors.response.use(
      (response) => response,
      tigerGamesErrorMiddleware,
    );
    rpc;
  }
}
