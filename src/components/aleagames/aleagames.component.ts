import { BetswapComponent, CasinoActionType } from '@bsgg/components/betswap';
import Cache from '@bsgg/lib/cache';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

import { RedisComponent } from '../common/redis';
import { RpcCommand, RpcComponent } from '../common/rpc';
import { CreateCasinoSessionInput, CreateCasinoSessionResponse } from '../softswiss';
// import { CreateCasinoSessionInput, CreateCasinoSessionResponse } from '../softswiss';
import {
  AleaGamesAuthenticateResponse,
  AleaGamesAvailableResponse,
  AleaGamesBalanceResponse,
  AleaGamesComponentConfig,
  // TigerGamesComponentConfig,
  AleaGamesComponentInterface,
  // TigerGamesErrorBody,
} from './aleagames.types';

export class AleaGamesComponent implements AleaGamesComponentInterface {
  private readonly logger: Logger;
  private readonly secretKey: string;
  private readonly casinoId: string;
  private readonly betswap: BetswapComponent;
  private readonly aleaGamesClient: AxiosInstance;
  private readonly cache: Cache;
  private readonly config: AleaGamesComponentConfig;

  private static defaultTTL = 600;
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

  public async availableGames(): Promise<AleaGamesAvailableResponse | null> {
    const endpoint = `${this.config.baseUrl}/api/graphql`;
    const headers = {
      Authorization: `Bearer ${this.config.bearerToken}`,
      'Alea-CasinoId': this.config.casinoId.toString(),
      'Content-Type': 'application/json',
      'Alea-EnvironmentId': this.config.environmentId.toString(),
    };

    const query = {
      query: `{
        gamesAvailable(jurisdictionCode: "CAO", size: 1) {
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
      return null;
    }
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
    launchUrl.searchParams.set('lobbyUrl', encodeURIComponent(lobbyUrl));
    launchUrl.searchParams.set('depositUrl', encodeURIComponent(depositUrl));

    if (rcinterval) launchUrl.searchParams.set('rcinterval', rcinterval);
    if (rcelapsed) launchUrl.searchParams.set('rcelapsed', rcelapsed);
    if (historyUrl) launchUrl.searchParams.set('historyUrl', encodeURIComponent(historyUrl));

    console.log('Launch URL:', launchUrl.toString());
    return launchUrl.toString();
  }

  public async createCasinoSessionLink(
    input: CreateCasinoSessionInput,
  ): Promise<CreateCasinoSessionResponse> {
    const { gameCode = '', userId, session, urls, isDemo } = input;
    const sessionId = uuidv4();
    this.cache.set(
      sessionId,
      JSON.stringify({
        userId,
        gameCode,
        isDemo,
        countryCode: input.session.country,
        currencyCode: input.currencyCode,
        lang: input.session.locale,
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

  public async getUserSession(sessionId: string): Promise<AleaGamesAuthenticateResponse> {
    const sessionString = await this.cache.get(sessionId);
    const session = sessionString ? JSON.parse(sessionString as string) : {};
    console.log({
      session,
    });
    return {
      country: session.country || 'FI',
      currency: session.currencyCode || 'EUR',
      casinoPlayerId: session.userId || '1234abc',
      isTest: session.isTest || false,
    };
  }

  public async getPlayerBalance(
    casinoPlayerId: string,
    currency: string,
  ): Promise<AleaGamesBalanceResponse> {
    const response = await this.betswap.processPlayerInfoRequest({
      client_player_id: `${casinoPlayerId}_${currency}_${currency}`,
      game: 'pragmaticexternal:SugarRush1',
    });
    console.log({
      response,
      client_player_id: `${casinoPlayerId}_${currency}_${currency}`,
      game: 'pragmaticexternal:SugarRush1',
    });
    return {
      realBalance: parseFloat((response.balance / 100).toFixed(2)) || 0,
      bonusBalance: 0,
    };
  }

  async processPlay(request: any): Promise<any> {
    // const casinoRequest = TigerGamesComponent.convertRequest(request);
    // try {
    //   console.log('processPlay casinoRequest ', JSON.stringify(casinoRequest));
    //   const game = casinoRequest.gamedetails.provider_name + ':' + casinoRequest.gamedetails.gameid;

    //   const clientPlayerId = casinoRequest.fundtransferrequest.playerinfo.client_player_id;

    //   const transactiontype = casinoRequest.fundtransferrequest.fundinfo.transactiontype;
    //   let action = CasinoActionType.Bet;
    //   if (transactiontype == 'credit') {
    //     action = CasinoActionType.Win;
    //   }

    //   const rollback = casinoRequest.fundtransferrequest.fundinfo.rollback;
    //   if (rollback) {
    //     action = CasinoActionType.Rollback;
    //   }

    //   const transactionId = casinoRequest.fundtransferrequest.fundinfo.transactionId;
    //   const actionId = transactionId + '_' + transactiontype;
    //   const roundId = casinoRequest.fundtransferrequest.fundinfo.roundId;
    //   const [userId, walletCurrencyCode, gameCurrencyCode] = clientPlayerId.split('_');

    //   const casino_request: CasinoRequest = {
    //     userId,
    //     walletCurrencyCode,
    //     gameCurrencyCode,
    //     game: casinoRequest.gamedetails.provider_name + ':' + casinoRequest.gamedetails.gameid,
    //     finished: casinoRequest.fundtransferrequest.fundinfo.endround || false,
    //     service: 'tigergames',
    //     gameId: roundId || transactionId || casinoRequest.gamedetails.gameid,
    //     actions: [
    //       {
    //         action,
    //         actionId,
    //         // actionId: transactionId || casinoRequest.fundtransferrequest.fundinfo.gamesessionid,
    //         amount: casinoRequest.fundtransferrequest.fundinfo.amount * 100,
    //       } as CasinoAction,
    //     ],
    //   };

    //   console.log('processPlay request', casino_request);

    //   const response = await this.betswap.processCasinoRequest(casino_request);
    //   console.log('processPlay response');
    //   console.log(response);

    //   if (response.balance === undefined) {
    //     const balanceData = await this.processPlayer({
    //       client_player_id: casinoRequest.fundtransferrequest.playerinfo.client_player_id,
    //       game,
    //     });
    //     response.balance = balanceData.balance;
    //   }

    //   return response;
    //   // return SoftswissComponent.convertResponse(response);
    // } catch (err) {
    //   console.log(err);
    //   console.log(JSON.stringify(err, null, 2));
    //   // const response = TigerGamesComponent.convertError(err);
    //   if (response.balance === undefined) {
    //     const game =
    //       casinoRequest.gamedetails.provider_name + ':' + casinoRequest.gamedetails.gameid;
    //     const balanceData = await this.getPlayerBalance({
    //       client_player_id: casinoRequest.fundtransferrequest.playerinfo.client_player_id,
    //       // game,
    //     });
    //     response.balance = balanceData.balance;
    //   }
    //   return response;
    // }
  }
}
