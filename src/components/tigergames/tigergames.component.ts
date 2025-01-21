import { BetswapComponent, CasinoAction } from '@bsgg/components/betswap';
import { CasinoActionType, CasinoRequest } from '@bsgg/components/betswap/betswap.types';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import Cache from '@bsgg/lib/cache';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosError, AxiosInstance } from 'axios';
import { camelCase, isNil, mapKeys } from 'lodash';
import qs from 'qs';
import { v4 as uuidv4 } from 'uuid';

import { RedisComponent } from '../common/redis';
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
  private readonly cache: Cache;
  private readonly config: any;

  private cmsCache: { version: number | null; exp: number } = { version: null, exp: 0 };

  private static defaultTTL = 600;
  constructor(config: any, betswap: BetswapComponent, rpc: RpcComponent, redis: RedisComponent) {
    this.logger = new Logger('TigerGamesAdapter');
    this.betswap = betswap;

    this.logger.info('TigerGamesComponent created');

    this.secretKey = config.secretKey;
    this.casinoId = config.casinoId;

    this.config = config;

    this.tigerGamesClient = axios.create({
      baseURL: config.baseUrl,
    });

    this.cache = new Cache(redis.client, { ttl: TigerGamesComponent.defaultTTL });

    rpc.registerHandler(RpcCommand.TigerCreateCasinoSessionLink, (data) =>
      this.createCasinoSessionLink(data as CreateCasinoSessionInput),
    );

    rpc.registerHandler(RpcCommand.GetTigerFreeSpins, (data) => this.getFreeSpins(data as any));

    rpc.registerHandler(RpcCommand.CancelTigerFreeSpins, (data) =>
      this.cancelFreeSpins(data as any),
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
    const token = await this.createCasinoSession(input);
    const data = await this.gameLaunch(input, token);

    const { url: link } = data;

    // const link = SoftswissComponent.pickCasinoGameLink(data);
    if (!link) {
      this.logger.warn(`Empty ${input.game} game session: ${JSON.stringify(data)}`);
      throw new Error('Game is unavailable');
    }
    return { link };
  }

  async createCasinoSession(input: any) {
    const url = `${this.config.baseUrl}/api/oauth/access_token`;
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
    };

    const data = qs.stringify({
      password: this.config.clientPassword,
      client_secret: this.config.clientSecret,
      client_id: this.getClientId(),
      username: this.config.username,
      grant_type: 'password',
    });

    console.log('createCasinoSession data: ', data);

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
    const url = `${this.config.baseUrl}/api/game/launchurl`;
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    };

    // console.log('gameLaunch');
    // console.log(input);

    const {
      currencyCode,
      gameCurrencyCode,
      session,
      isDemo,
      gameCode = '',
      gameProvider = '',
    } = input;

    const uuid = uuidv4().replace(/-/g, '');
    const clientPlayerId = `${input.userId}_${currencyCode}_${gameCurrencyCode}`;

    const isDemoMode = isDemo || false;

    const formData = new URLSearchParams();
    formData.append('client_id', this.getClientId(gameCurrencyCode));
    formData.append('client_player_id', clientPlayerId);
    formData.append('client_player_id', clientPlayerId);
    formData.append('game_code', gameCode);
    formData.append('demo', isDemoMode.toString());
    formData.append('game_provider', gameProvider);
    formData.append('country_code', session.country);
    formData.append('currency_code', gameCurrencyCode);
    formData.append('lang', session.locale);
    formData.append('token', uuid);
    formData.append('ip_address', session.ip);

    this.cache.set(
      uuid,
      JSON.stringify({
        clientPlayerId,
        gameCode,
        gameProvider,
        isDemoMode,
        countryCode: input.session.country,
        currencyCode: input.currencyCode,
        lang: input.session.locale,
      }),
    );

    console.log('TigergameLaunch formData ', formData);
    console.log('TigergameLaunch token ', token);
    console.log('TigergameLaunch all formData parameters:', formData.toString());

    try {
      const response = await axios.post(url, formData, { headers });
      console.log('TigergameLaunch Response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('Error launching game:', error.response ? error.response.data : error.message);
      throw error;
    }
  }

  async processPlayer(request: any): Promise<any> {
    console.log('processPlayer');
    console.log(request);
    // const casinoRequest = TigerGamesComponent.convertRequest(request);
    try {
      let game = '';
      let storedData;
      try {
        if (!request.game) {
          storedData = await this.cache.get(request.token);
          storedData = JSON.parse(storedData);
          game = `${storedData.gameProvider}:${storedData.gameCode}`;
        } else {
          game = request.game;
        }
      } catch (error) {
        console.error('Error getting stored data:', error);
      }

      const response = await this.betswap.processPlayerInfoRequest({
        ...request,
        game,
      });
      console.log('response');
      console.log(response);
      return response;
      // return SoftswissComponent.convertResponse(response);
    } catch (err) {
      console.log(JSON.stringify(err, null, 2));
      return TigerGamesComponent.convertError(err);
    }
  }

  async processPlay(request: any): Promise<any> {
    const casinoRequest = TigerGamesComponent.convertRequest(request);
    try {
      console.log('processPlay casinoRequest ', JSON.stringify(casinoRequest));
      const game = casinoRequest.gamedetails.provider_name + ':' + casinoRequest.gamedetails.gameid;

      // if (casinoRequest.fundtransferrequest.fundinfo.amount == 0) {
      //   const balanceData = await this.processPlayer({
      //     client_player_id: casinoRequest.fundtransferrequest.playerinfo.client_player_id,
      //     game,
      //   });

      //   return {
      //     status: 200,
      //     balance: balanceData.balance,
      //   };
      // }

      const clientPlayerId = casinoRequest.fundtransferrequest.playerinfo.client_player_id;

      const transactiontype = casinoRequest.fundtransferrequest.fundinfo.transactiontype;
      let action = CasinoActionType.Bet;
      if (transactiontype == 'credit') {
        action = CasinoActionType.Win;
      }

      const rollback = casinoRequest.fundtransferrequest.fundinfo.rollback;
      if (rollback) {
        action = CasinoActionType.Rollback;
      }

      const transactionId = casinoRequest.fundtransferrequest.fundinfo.transactionId;
      const actionId = transactionId + '_' + transactiontype;
      const roundId = casinoRequest.fundtransferrequest.fundinfo.roundId;
      const [userId, walletCurrencyCode, gameCurrencyCode] = clientPlayerId.split('_');

      const casino_request: CasinoRequest = {
        userId,
        walletCurrencyCode,
        gameCurrencyCode,
        game: casinoRequest.gamedetails.provider_name + ':' + casinoRequest.gamedetails.gameid,
        finished: casinoRequest.fundtransferrequest.fundinfo.endround || false,
        service: 'tigergames',
        gameId: roundId || transactionId || casinoRequest.gamedetails.gameid,
        actions: [
          {
            action,
            actionId,
            // actionId: transactionId || casinoRequest.fundtransferrequest.fundinfo.gamesessionid,
            amount: casinoRequest.fundtransferrequest.fundinfo.amount * 100,
          } as CasinoAction,
        ],
      };

      console.log('processPlay request', casino_request);

      const response = await this.betswap.processCasinoRequest(casino_request);
      console.log('processPlay response');
      console.log(response);

      if (response.balance === undefined) {
        const balanceData = await this.processPlayer({
          client_player_id: casinoRequest.fundtransferrequest.playerinfo.client_player_id,
          game,
        });
        response.balance = balanceData.balance;
      }

      return response;
      // return SoftswissComponent.convertResponse(response);
    } catch (err) {
      console.log(err);
      console.log(JSON.stringify(err, null, 2));
      const response = TigerGamesComponent.convertError(err);
      if (response.balance === undefined) {
        const game =
          casinoRequest.gamedetails.provider_name + ':' + casinoRequest.gamedetails.gameid;
        const balanceData = await this.processPlayer({
          client_player_id: casinoRequest.fundtransferrequest.playerinfo.client_player_id,
          game,
        });
        response.balance = balanceData.balance;
      }
      return response;
    }
  }

  async processInjury(request: any): Promise<any> {
    console.log('processInjury');
    console.log(request);
    const response = await this.betswap.processInjuryRequest(request);
    console.log('response');
    console.log(response);
    return response;
  }

  static convertRequest(request: any): any {
    // const { currency, ...other } = request;
    const converted = mapKeys(request, (v, k) => camelCase(k)) as unknown as CasinoRequest;
    // const [userId, walletCurrencyCode] = converted.userId.split('_');
    // converted.userId = userId;
    // converted.walletCurrencyCode = walletCurrencyCode;
    // converted.gameCurrencyCode = currency;
    // if (actions) {
    //   converted.actions = actions.map((action) =>
    //     mapKeys(action, (v, k) => camelCase(k)),
    //   ) as unknown as CasinoAction[];
    // }
    return converted;
  }

  static convertError(err: unknown): any {
    const errorDetails: any = (err instanceof RpcError && (err as RpcError).details) || {
      message: 'Unknown error',
      code: 500,
      description: '',
    };
    // const error: { status: number; message: string } =
    //   SoftswissErrorsMap[errorDetails.code] ?? SoftswissErrorsMap[500];
    const body: any = {
      code: errorDetails.code,
      message: errorDetails.message,
      description: errorDetails.description,
    };
    if (!isNil(errorDetails.balance)) {
      body.balance = errorDetails.balance;
    }
    return {
      status: errorDetails.code,
      body,
    };
  }

  getClientId(currencyCode: string = ''): string {
    if (this.config[`client${currencyCode}Id`]) {
      return this.config[`client${currencyCode}Id`];
    }

    return this.config.clientId;
  }

  getClientApiKey(): string {
    return this.config.clientApiKey;
  }

  async getFreeSpins(data: any) {
    this.logger.info('Granting free spins to player');

    const url = `${this.config.baseUrl}/api/game/freeround/give`;
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await this.createCasinoSession(data)}`,
    };

    const requestBody = {
      client_id: this.getClientId(data.currency),
      client_player_id: `${data.userId}_${data.currencyCode}_${data.gameCurrencyCode}`,
      game_code: data.gameCode,
      total_rounds: data.freespinsQuantity,
      // value: data.freespinsQuantity,
      currency: data.currencies?.code,
      start_at: new Date().toISOString(),
      expired_at: data.validUntil,
      freeroundid: uuidv4().replace(/-/g, ''), // Generate unique freeround ID
      ...(data.lines && { lines: data.lines }),
      ...(data.coins && { coins: data.coins }),
    };

    this.logger.debug('Sending free spins request');
    this.logger.debug(requestBody);

    try {
      console.log({
        data,
        headers,
        url,
        requestBody,
      });

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });
      const json: any = await response.json();

      this.logger.info('Free spins granted successfully');
      this.logger.info(JSON.stringify(json));
      return json.data;
    } catch (error: any) {
      this.logger.error(
        'Error granting free spins',
        error.response ? error.response.data : error.message,
      );
      throw new RpcError('Failed to grant free spins', {
        code: error.response?.status ?? 500,
        message: error.response?.data?.message ?? 'Unknown error',
        description: error.response?.data?.description ?? '',
      });
    }
  }

  async cancelFreeSpins(data: any) {
    console.log('cancelFreeSpins');
    console.log(data);
    return {};
  }
}
