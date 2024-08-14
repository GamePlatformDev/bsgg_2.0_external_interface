import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosError, AxiosInstance } from 'axios';
import qs from 'qs';
import { v4 as uuidv4 } from 'uuid';

import { RpcCommand, RpcComponent } from '../common/rpc';
import { CreateCasinoSessionInput, CreateCasinoSessionResponse } from '../softswiss';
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

    rpc.registerHandler(RpcCommand.TigerCreateCasinoSessionLink, (data) =>
      this.createCasinoSessionLink(data as CreateCasinoSessionInput),
    );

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

  async createCasinoSessionLink(
    input: CreateCasinoSessionInput,
  ): Promise<CreateCasinoSessionResponse> {
    const token = await this.createCasinoSession();
    const data = await this.gameLaunch(input, token);

    const { url: link } = data;

    // const link = SoftswissComponent.pickCasinoGameLink(data);
    if (!link) {
      this.logger.warn(`Empty ${input.game} game session: ${JSON.stringify(data)}`);
      throw new Error('Game is unavailable');
    }
    return { link };
  }

  async createCasinoSession() {
    const authorizationToken = 'be0de60bd6bc0eeea323ec4b9af8fb75178131e1ca42dcc8fcdcbc346633452a';
    const url = 'https://gameportal-staging.tiger-games.com/api/oauth/access_token';
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: authorizationToken,
    };

    const data = qs.stringify({
      password: 'fZEFsQrvPs',
      client_secret: '7wXZqpjYhQs5xpcfic2qg3QpnNJXJyxjtA1VyGc8',
      client_id: '11101',
      username: 'betswapp@tiger-games.com',
      grant_type: 'password',
    });

    let accessToken = '';

    try {
      const response = await axios.post(url, data, { headers });
      accessToken = response?.data?.access_token;
    } catch (error: any) {
      console.error(
        'Error getting access token:',
        error.response ? error.response.data : error.message,
      );
      throw error;
    }

    return accessToken;
  }

  async gameLaunch(input: CreateCasinoSessionInput, token: string) {
    const url = 'https://gameportal-staging.tiger-games.com/api/game/launchurl';
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    };

    console.log('gameLaunch');
    console.log(input);

    const uuid = uuidv4().replace(/-/g, '');

    const clientPlayerId = input.userId;
    const gameCode = input.gameCode || '';
    const gameProvider = input.gameProvider || '';

    const formData = new URLSearchParams();
    formData.append('client_id', '11101');
    formData.append('client_player_id', clientPlayerId);
    formData.append('game_code', gameCode);
    formData.append('game_provider', gameProvider);
    formData.append('country_code', input.session.country);
    formData.append('currency_code', input.currencyCode);
    formData.append('lang', input.session.locale);
    formData.append('token', uuid);

    console.log(formData);

    try {
      const response = await axios.post(url, formData, { headers });
      console.log('Response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('Error launching game:', error.response ? error.response.data : error.message);
      throw error;
    }
  }
}
