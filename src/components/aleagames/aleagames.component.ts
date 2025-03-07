import {
  BetswapComponent,
  CasinoAction,
  CasinoActionType,
  CasinoRequest,
} from '@bsgg/components/betswap';
import Cache from '@bsgg/lib/cache';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

import { RedisComponent } from '../common/redis';
import { RpcCommand, RpcComponent } from '../common/rpc';
import { CreateCasinoSessionInput, CreateCasinoSessionResponse } from '../softswiss';
import {
  AleaGamesAuthenticateResponse,
  AleaGamesAvailableResponse,
  AleaGamesBalanceResponse,
  AleaGamesComponentConfig,
  AleaGamesComponentInterface,
  AleaGamesErrorGeneral,
  AleaGamesReadyResponse,
  AleaGamesTransactionErrorResponse,
  AleaGamesTransactionRequest,
  AleaGamesTransactionResponse,
} from './aleagames.types';

export class AleaGamesComponent implements AleaGamesComponentInterface {
  private readonly logger: Logger;
  private readonly secretKey: string;
  private readonly casinoId: string;
  private readonly betswap: BetswapComponent;
  private readonly aleaGamesClient: AxiosInstance;
  private readonly cache: Cache;
  private readonly config: AleaGamesComponentConfig;

  private static defaultTTL = 300;
  constructor(
    config: AleaGamesComponentConfig,
    betswap: BetswapComponent,
    rpc: RpcComponent,
    redis: RedisComponent,
  ) {
    this.logger = new Logger('AleaGamesAdapter');
    this.betswap = betswap;

    this.logger.info('AleaGamesComponent created');

    this.secretKey = config.secretKey;
    this.casinoId = config.casinoId;

    this.config = config;

    this.aleaGamesClient = axios.create({
      baseURL: config.baseUrl,
    });

    rpc.registerHandler(RpcCommand.AleaCreateCasinoSessionLink, (data) =>
      this.createCasinoSessionLink(data as CreateCasinoSessionInput),
    );

    rpc.registerHandler(RpcCommand.AleaGamesGetGames, (data) =>
      this.getGames(data as { page: number }),
    );

    rpc.registerHandler(RpcCommand.GetAleaFreeSpins, (data) => this.getFreeSpins(data));

    rpc.registerHandler(RpcCommand.CancelAleaFreeSpins, (data) => this.cancelFreeSpins(data));

    this.cache = new Cache(redis.client, { ttl: AleaGamesComponent.defaultTTL });
  }

  public async validateSignature(
    casinoSessionId: string,
    providedSignature: string,
  ): Promise<boolean> {
    const secretApiKey = this.config.secretKey;
    const hash = crypto
      .createHash('sha512')
      .update(casinoSessionId + secretApiKey)
      .digest('hex');
    return hash === providedSignature;
  }

  private async getGames(data: { page: number }): Promise<any | null> {
    const { page = 0 } = data;
    try {
      const isDev = this.config.environmentId == 1085;

      if (isDev) {
        const response = await this.availableGames(page);
        return response?.data.gamesAvailable;
      } else {
        const response = await this.gamesReady(page);
        return response?.data.gamesReady;
      }
    } catch (error) {
      console.error('Error fetching all games:', (error as Error).message);
      return null;
    }
  }

  public async availableGames(pageNumber: number = 0): Promise<AleaGamesAvailableResponse | null> {
    const endpoint = `${this.config.baseUrl}/api/graphql`;
    const headers = {
      Authorization: `Bearer ${this.config.bearerToken}`,
      'Alea-CasinoId': this.config.casinoId.toString(),
      'Content-Type': 'application/json',
      'Alea-EnvironmentId': this.config.environmentId.toString(),
    };

    const query = {
      query: `{
        gamesAvailable(jurisdictionCode: "CAO", size: 50, page: ${pageNumber}) {
          page {
            number
            size
            totalPages
            totalElements
          }
          results {
            id
            name
            software {
              id
              name
            }
            type
            status
            genre
            jackpot
            freeSpinsCurrencies
            ratio
            rtp
            volatility
            minBet
            maxBet
            maxExposure
            maxWinMultiplier
            lines
            hitFrequency
            buyFeature
            releaseDate
            features
            assetsLink
            thumbnailLinks
            demoAvailable
          }
        }
      }`,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(query),
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: AleaGamesAvailableResponse =
        (await response.json()) as AleaGamesAvailableResponse;
      return data;
    } catch (error) {
      console.error('Error fetching AleaGames available games:', (error as Error).message);
      console.error(error);
      return null;
    }
  }

  public async gamesReady(
    pageNumber: number = 0,
    size: number = 50,
    jurisdictionCode: string = 'CAO',
    sort?: string | string[],
    gameId?: number,
    softwareId?: number,
    releaseDateFrom?: string,
    releaseDateTo?: string,
  ): Promise<AleaGamesReadyResponse | null> {
    const endpoint = `${this.config.baseUrl}/api/graphql`;
    const headers = {
      Authorization: `Bearer ${this.config.bearerToken}`,
      'Alea-CasinoId': this.config.casinoId.toString(),
      'Content-Type': 'application/json',
      'Alea-EnvironmentId': this.config.environmentId.toString(),
    };

    const filters: { [key: string]: any } = {
      jurisdictionCode,
      size,
      page: pageNumber,
      ...(sort && { sort }),
      ...(gameId && { gameId }),
      ...(softwareId && { softwareId }),
      ...(releaseDateFrom && { releaseDateFrom }),
      ...(releaseDateTo && { releaseDateTo }),
    };

    const query = {
      query: `{
        gamesReady(${Object.entries(filters)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join(', ')}) {
          page {
            number
            size
            totalPages
            totalElements
          }
          results {
            id
            name
            software {
              id
              name
            }
            type
            status
            genre
            jackpot
            freeSpinsCurrencies
            ratio
            rtp
            volatility
            minBet
            maxBet
            maxExposure
            maxWinMultiplier
            lines
            hitFrequency
            buyFeature
            releaseDate
            features
            assetsLink
            thumbnailLinks
            demoAvailable
          }
        }
      }`,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(query),
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: AleaGamesReadyResponse = (await response.json()) as AleaGamesReadyResponse;
      return data;
    } catch (error) {
      console.error('Error fetching AleaGames ready games:', (error as Error).message);
      console.error(error);
      return null;
    }
  }

  public isDev() {
    return this.config.environmentId == 1085;
  }

  public async launchGame(
    gameId: string,
    casinoSessionId: string,
    environmentId: string,
    locale: string,
    device: string,
    gameMode: string,
    lobbyUrl: string,
    depositUrl: string,
    rcinterval?: string,
    rcelapsed?: string,
    historyUrl?: string,
  ): Promise<string> {
    const launchUrl = new URL(`${this.config.playUrl}/api/v1/games/${gameId}`);
    launchUrl.searchParams.set('casinoSessionId', casinoSessionId);
    launchUrl.searchParams.set('environmentId', environmentId);
    launchUrl.searchParams.set('locale', locale);
    launchUrl.searchParams.set('device', device);
    launchUrl.searchParams.set('gameMode', gameMode);

    if (rcinterval) launchUrl.searchParams.set('rcinterval', rcinterval);
    if (rcelapsed) launchUrl.searchParams.set('rcelapsed', rcelapsed);
    if (historyUrl) launchUrl.searchParams.set('historyUrl', historyUrl);
    if (lobbyUrl) launchUrl.searchParams.set('lobbyUrl', lobbyUrl);
    if (depositUrl) launchUrl.searchParams.set('depositUrl', depositUrl);

    return launchUrl.toString();
  }

  public async createCasinoSessionLink(
    input: CreateCasinoSessionInput,
  ): Promise<CreateCasinoSessionResponse> {
    const {
      game = '',
      gameCode = '',
      userId,
      session,
      urls,
      isDemo,
      gameCurrencyCode,
      currencyCode,
    } = input;
    const sessionId = uuidv4();
    this.cache.set(
      sessionId,
      JSON.stringify({
        userId,
        casinoPlayerId: `${userId}_${currencyCode}_${gameCurrencyCode}`,
        game,
        gameCode,
        isDemo,
        countryCode: session.country,
        currencyCode,
        gameCurrencyCode,
        lang: session.locale,
      }),
    );
    const link = await this.launchGame(
      gameCode,
      sessionId,
      this.config.environmentId.toString(),
      session.locale,
      'DESKTOP',
      isDemo ? 'DEMO' : 'REAL',
      urls.return,
      urls.deposit,
    );
    return { link };
  }

  public async isSessionExpirated(casinoSessionId: string): Promise<boolean> {
    const data = await this.cache.get(casinoSessionId);
    if (data === null || !data) {
      return true;
    }
    this.cache.set(casinoSessionId, data, AleaGamesComponent.defaultTTL);
    return false;
  }

  public async isBetDeclined(betId: string): Promise<boolean> {
    const data = await this.cache.get(betId);
    if (data === null || !data) {
      return false;
    }
    return true;
  }

  public async getUserSession(sessionId: string): Promise<AleaGamesAuthenticateResponse> {
    const sessionString = await this.cache.get(sessionId);
    const session = sessionString ? JSON.parse(sessionString as string) : {};
    return {
      country: session.country || session.countryCode,
      currency: session.gameCurrencyCode,
      casinoPlayerId: session.casinoPlayerId,
      isTest: session.isTest || false,
    };
  }

  public async getPlayerBalance(
    casinoPlayerId: string,
    currency: string,
    game: string,
  ): Promise<AleaGamesBalanceResponse> {
    console.log({
      client_player_id: casinoPlayerId,
      game,
      service: 'aleagames',
    });
    const response = await this.betswap.processPlayerInfoRequest({
      client_player_id: casinoPlayerId,
      game,
      service: 'aleagames',
    });

    return {
      realBalance: parseFloat((response.balance / 100).toFixed(2)) || 0,
      bonusBalance: 0,
    };
  }

  async processFreeSpinsRequest(request: any): Promise<any> {
    const data = await this.betswap.processCasinoFreespinsRequest({
      bonus_id: request?.operatorFreeSpin?.bonusId,
      status: 'played',
      total_amount: request?.operatorFreeSpin?.amount,
      currency: request?.operatorFreeSpin?.currency,
    });
    return {
      id: request.id,
      realBalance: parseFloat((data.balance / 100).toFixed(2)) || 0,
      bonusBalance: 0,
      isAlreadyProcessed: false,
    };
  }

  async processPlay(
    request: AleaGamesTransactionRequest,
  ): Promise<AleaGamesTransactionResponse | AleaGamesTransactionErrorResponse> {
    try {
      let action = CasinoActionType.Bet;
      if (request.type == 'WIN') {
        action = CasinoActionType.Win;
      }
      if (request.type == 'ROLLBACK') {
        action = CasinoActionType.Rollback;
      }
      const [userId, walletCurrencyCode, gameCurrencyCode] =
        request.player.casinoPlayerId.split('_');

      const createCasinoRequest = (
        actionType: CasinoActionType,
        amount: number = 0,
      ): CasinoRequest => ({
        userId,
        walletCurrencyCode,
        gameCurrencyCode,
        game: request.game.id.toString(),
        finished: request.round.status === 'COMPLETED' || false,
        service: 'aleagames',
        gameId: request.round.id || request.id,
        actions: [
          {
            action: actionType,
            actionId: request.id,
            amount: (Number(amount) || Number(request?.amount || 0) || 0) * 100,
            originalActionId:
              actionType === CasinoActionType.Rollback && request.transaction
                ? request.transaction?.id
                : undefined,
          } as CasinoAction,
        ],
      });

      let response;
      if (request.type === 'BET_WIN') {
        // Send BET request first
        const betRequest = createCasinoRequest(CasinoActionType.Bet, request.bet?.amount);
        try {
          await this.betswap.processCasinoRequest(betRequest);
        } catch (error) {
          console.error('Error processing AleaGames transaction:', (error as Error).message);

          if (
            (error as AleaGamesErrorGeneral).details.description ===
            'Player has not enough funds to process an action'
          ) {
            throw error;
          }

          if (
            (error as AleaGamesErrorGeneral).details.description === 'Casino game id was not passed'
          ) {
            throw error;
          }
        }

        // Then send WIN request
        const winRequest = createCasinoRequest(CasinoActionType.Win, request.win?.amount);
        response = await this.betswap.processCasinoRequest(winRequest);
      } else {
        // Handle single action requests
        const casinoRequest = createCasinoRequest(action);
        response = await this.betswap.processCasinoRequest(casinoRequest);
      }

      // const response = await this.betswap.processCasinoRequest(casino_request);

      const balanceData = await this.getPlayerBalance(
        request.player.casinoPlayerId,
        request.currency,
        request.game.id.toString(),
      );

      const transactionResponse: AleaGamesTransactionResponse = {
        realBalance: balanceData.realBalance,
        bonusBalance: balanceData.bonusBalance,
        realAmount: request.amount,
        bonusAmount: 0,
      };

      if (request.type === 'BET_WIN') {
        transactionResponse.bet = {
          realAmount: request.bet?.amount || 0,
          bonusAmount: 0,
        };
        transactionResponse.win = {
          realAmount: request.win?.amount || 0,
          bonusAmount: 0,
        };
      }

      return transactionResponse;
    } catch (error) {
      const aleaGamesError = error as AleaGamesErrorGeneral;
      console.error('Error processing AleaGames transaction:', (error as Error).message);
      if (aleaGamesError.details.description === 'Duplicate transaction detected') {
        const balanceData = await this.getPlayerBalance(
          request.player.casinoPlayerId,
          request.currency,
          request.game.id.toString(),
        );

        const transactionResponse: AleaGamesTransactionResponse = {
          realBalance: balanceData.realBalance,
          bonusBalance: balanceData.bonusBalance,
          realAmount: request.amount,
          bonusAmount: 0,
          isAlreadyProcessed: true,
        };

        if (request.type === 'BET_WIN') {
          transactionResponse.bet = {
            realAmount: request.bet?.amount || 0,
            bonusAmount: 0,
          };
          transactionResponse.win = {
            realAmount: request.win?.amount || 0,
            bonusAmount: 0,
          };
        }

        return transactionResponse;
      }

      if (aleaGamesError.details.description === 'Original transaction was not found') {
        const balanceData = await this.getPlayerBalance(
          request.player.casinoPlayerId,
          request.currency,
          request.game.id.toString(),
        );

        if (request.transaction?.id) {
          await this.cache.set(request.transaction?.id, JSON.stringify(request));
          return {
            realBalance: balanceData.realBalance,
            bonusBalance: balanceData.bonusBalance,
            realAmount: request.amount,
            bonusAmount: 0,
            id: request.id,
            isNotFound: true,
          };
        }
      }

      if (
        aleaGamesError.details.description === 'Player has not enough funds to process an action'
      ) {
        throw aleaGamesError;
      }

      if (aleaGamesError.details.description === 'Casino game id was not passed') {
        throw aleaGamesError;
      }

      return {
        status: 'ERROR',
        code: 'GENERAL_ERROR',
        message: 'Unable to process the transaction',
      };
    }
  }

  public validateBalanceSignature(
    casinoSessionId: string,
    currency: string,
    gameId: string,
    integratorId: string,
    softwareId: string,
    receivedSignature: string,
  ): boolean {
    const signatureParams = `${casinoSessionId}${currency}${gameId}${integratorId}${softwareId}`;
    // Generate the expected signature
    const expectedSignature = crypto
      .createHash('sha512')
      .update(signatureParams + this.secretKey)
      .digest('hex');

    return receivedSignature === `SHA-512=${expectedSignature}`;
  }

  async getFreeSpins(data: any): Promise<any> {
    try {
      const {
        userId: casinoPlayerId,
        casinoBonusId = uuidv4().replace(/-/g, ''),
        // country = 'AM',
        currencies,
        softwareId = 6,
        betLevel: level = 1,
        freespinsQuantity: amount,
        gameId = 204,
        startAt,
        // startAt = '2025-01-21T00:01:02Z',
        expireAt,
        // expireAt = '2025-01-28T00:01:02Z',
        currencyCode,
        gameCurrencyCode,
        isCurrencySupported,
      } = data;

      const { code: currency } = currencies;
      const { country = 'AM' } = data.user;

      const USD = 'USD';
      const casinoPlayerIdFinal = isCurrencySupported
        ? `${casinoPlayerId}_${currencyCode}_${currencyCode}`
        : `${casinoPlayerId}_${currencyCode}_${USD}`;

      // Construct the request payload
      const requestBody = {
        casinoPlayerId: `${casinoPlayerIdFinal}`,
        casinoBonusId,
        country,
        currency: isCurrencySupported ? currencyCode : USD,
        softwareId,
        level,
        amount,
        games: [
          {
            id: gameId,
          },
        ],
        ...(startAt && { startAt }),
        ...(expireAt && { expireAt }),
      };
      console.log({
        currencyCode,
        requestBody,
      });

      // Generate the Digest header
      const signature = crypto
        .createHash('sha512')
        .update(JSON.stringify(requestBody) + this.secretKey)
        .digest('hex');

      // Set up headers
      const headers = {
        Authorization: `Bearer ${this.config.bearerToken}`,
        Digest: `SHA-512=${signature}`,
        'Alea-CasinoId': this.casinoId,
        ...(this.config.environmentId && {
          'Alea-EnvironmentId': this.config.environmentId.toString(),
        }),
        'Content-Type': 'application/json',
      };

      // Send the request
      // const response = await fetch(`${this.config.baseUrl}/api/v1/free-spins`, {
      const response = await fetch(`https://bonus-api.aleaplay.com/api/v1/free-spins`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });

      // Process the response
      if (response.status === 201) {
        const responseData: any = await response.json();
        return {
          id: responseData?.id,
          realBalance: 0,
          bonusBalance: 0,
          realAmount: amount,
          bonusAmount: 0,
        };
      }

      throw new Error('Unexpected response status: ' + response.status);
    } catch (error: any) {
      console.error('Error in getFreeSpins:', error);
      console.error({
        error,
      });

      if (error.response) {
        const aleaError: any = {
          details: {
            description: error.response.data.errors?.[0]?.message || 'Unknown error',
            code: error.response.data.errors?.[0]?.code || 'UNKNOWN_ERROR',
          },
        };
        return aleaError;
      }

      throw error;
    }
  }

  async cancelFreeSpins(data: any): Promise<any> {
    console.log('cancel free spins', data);
    const { casinoBonusId } = data;
    try {
      const signature = crypto
        .createHash('sha512')
        .update(casinoBonusId + this.secretKey)
        .digest('hex');

      const headers = {
        Authorization: `Bearer ${this.config.bearerToken}`,
        Digest: `SHA-512=${signature}`,
        'Alea-CasinoId': this.casinoId,
        ...(this.config.environmentId && {
          'Alea-EnvironmentId': this.config.environmentId.toString(),
        }),
      };

      // Send the DELETE request
      const response = await fetch(
        `https://bonus-api.aleaplay.com/api/v1/free-spins/${casinoBonusId}`,
        {
          method: 'DELETE',
          headers,
        },
      );

      // Process the response
      if (response.status === 204) {
        console.log(`Free spins with casinoBonusId ${casinoBonusId} successfully cancelled.`);
        return;
      }

      // Handle errors
      const responseData = (await response.json()) as any;
      console.error('Error cancelling free spins:', responseData);
      throw new Error(
        responseData?.errors?.[0]?.message || `Unexpected response status: ${response.status}`,
      );
    } catch (error: any) {
      console.error('Error in cancelFreeSpins:', error);
      throw error;
    }
  }
}
