import crypto from 'node:crypto';

import { BetswapComponent, CasinoAction } from '@bsgg/components/betswap';
import { CasinoRequest, CasinoResponse } from '@bsgg/components/betswap/betswap.types';
import { RpcError, RpcErrorDetails } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { SoftswissErrorsMap } from '@bsgg/components/softswiss/softswiss.constants';
import { Logger } from '@bsgg/lib/logger';
import { doWhilst } from 'async';
import axios, { AxiosError, AxiosInstance } from 'axios';
import dayjs from 'dayjs';
import { camelCase, isNil, mapKeys, snakeCase } from 'lodash';

import { SoftswissComponentInterface } from './softswiss.component interface';
import {
  CreateCasinoSessionInput,
  CreateCasinoSessionResponse,
  SoftswissCmsGame,
  SoftswissCmsGameResponse,
  SoftswissCmsGamesResponse,
  SoftswissComponentConfig,
  SoftswissError,
  SoftswissErrorBody,
  SoftswissFreespinCancelInput,
  SoftswissFreespinIssueInput,
  SoftswissFreespinsRequest,
  SoftswissFreespinsResponse,
  SoftswissGame,
  SoftswissRequest,
  SoftswissResponse,
  SoftswissSession,
  SoftswissTransaction,
} from './softswiss.types';

export class SoftswissComponent implements SoftswissComponentInterface {
  private readonly logger: Logger;
  private readonly secretKey: string;
  private readonly casinoId: string;
  private readonly betswap: BetswapComponent;
  private readonly cmsClient: AxiosInstance;
  private readonly softswissClient: AxiosInstance;

  private cmsCache: { version: number | null; exp: number } = { version: null, exp: 0 };

  constructor(config: SoftswissComponentConfig, betswap: BetswapComponent, rpc: RpcComponent) {
    this.logger = new Logger('SoftswissAdapter');
    this.betswap = betswap;

    this.secretKey = config.secretKey;
    this.casinoId = config.casinoId;

    this.cmsClient = axios.create({
      baseURL: 'https://api.storyblok.com/v2',
      params: { token: config.cmsToken },
    });

    this.softswissClient = axios.create({
      baseURL: config.baseUrl,
    });

    const axiosErrorMiddleware = (error: AxiosError) => {
      const { response } = error as AxiosError<{ message: string }>;
      const message = response?.data?.message ?? response?.statusText ?? error.message;
      const err = new Error(`${response?.status}: ${message}`);
      return Promise.reject(err);
    };

    const softswissErrorMiddleware = (error: AxiosError) => {
      const { response } = error as AxiosError<SoftswissErrorBody>;
      const { data, statusText } = response ?? {};
      this.logger.error(`Softswiss error`, data);
      const message = data?.message ?? statusText ?? error.message;
      const code = data?.code ?? 500;
      const description = data?.description ?? '';
      const softswissError = SoftswissErrorsMap[code];
      if (!softswissError) {
        this.logger.warn(`Unhandled softswiss error: ${message}: ${JSON.stringify(data ?? {})}`);
      }
      throw new RpcError(softswissError?.message ?? message, { code, message, description });
    };

    this.cmsClient.interceptors.response.use((response) => response, axiosErrorMiddleware);
    this.softswissClient.interceptors.response.use(
      (response) => response,
      softswissErrorMiddleware,
    );

    rpc.registerHandler(RpcCommand.GetCasinoGames, () => this.getCasinoGames());
    rpc.registerHandler(RpcCommand.GetCasinoGame, (data) =>
      this.getCasinoGame((data as { gameId: string }).gameId),
    );

    rpc.registerHandler(RpcCommand.CreateCasinoSession, (data) =>
      this.createCasinoSession(data as CreateCasinoSessionInput),
    );

    rpc.registerHandler(RpcCommand.CreateCasinoSessionLink, (data) =>
      this.createCasinoSessionLink(data as CreateCasinoSessionInput),
    );

    rpc.registerHandler(RpcCommand.GetFreeSpins, (data) =>
      this.getFreeSpins(data as SoftswissFreespinIssueInput),
    );

    rpc.registerHandler(RpcCommand.CanselFreeSpins, (data) =>
      this.cancelFreeSpins(data as SoftswissFreespinCancelInput),
    );
  }

  async processPlay(request: SoftswissRequest): Promise<SoftswissResponse | SoftswissError> {
    const casinoRequest = SoftswissComponent.convertRequest(request);
    try {
      const response = await this.betswap.processCasinoRequest(casinoRequest);
      return SoftswissComponent.convertResponse(response);
    } catch (err) {
      console.log(JSON.stringify(err, null, 2));
      return SoftswissComponent.convertError(err);
    }
  }

  async processFreespinsRequest(
    request: SoftswissFreespinsRequest,
  ): Promise<SoftswissFreespinsResponse | SoftswissError> {
    try {
      return await this.betswap.processCasinoFreespinsRequest(request);
    } catch (err) {
      console.log(JSON.stringify(err, null, 2));
      throw SoftswissComponent.convertError(err);
    }
  }

  checkSignature(payload: Buffer, signature: string): boolean {
    if (!this.secretKey) return true;
    const hmac = this.generateSignature(payload);
    return hmac === signature;
  }

  private generateSignature(payload: Buffer): string {
    if (!this.secretKey) return '';
    const hmac = crypto.createHmac('sha256', this.secretKey);
    return hmac.update(payload).digest('hex');
  }

  async getCasinoGames() {
    const perPage = 100;
    const initial = await this.cmsClient.get<SoftswissCmsGamesResponse>('/cdn/stories', {
      params: { content_type: 'game', version: 'published', per_page: 1 },
    });

    const total = +(initial.headers.total ?? 0);
    const { cv } = initial.data;
    this.updateCacheVersion(cv);

    if (!total) throw new Error('Total header is missing from response');
    const totalPages = Math.ceil(total / perPage);

    let page = 0;
    let casinoGames: SoftswissGame[] = [];
    await doWhilst(
      async () => {
        this.logger.debug(`Fetching casino games page #${page}`);
        const { data } = await this.cmsClient.get<SoftswissCmsGamesResponse>('/cdn/stories', {
          params: {
            content_type: 'game',
            version: 'published',
            sort_by: 'position:desc',
            page,
            per_page: perPage,
            cv,
          },
        });
        const pageGames = SoftswissComponent.convertCmsResponse(data);
        casinoGames = casinoGames.concat(pageGames);
        page++;
        return page;
      },
      (p: number, cb) => {
        cb(null, p < totalPages);
      },
    );
    return casinoGames;
  }

  private getCacheVersion(): number | null {
    if (!this.cmsCache.version || Date.now() < this.cmsCache.exp) return null;
    return this.cmsCache.version;
  }

  private updateCacheVersion(version: number) {
    this.cmsCache.version = version;
    this.cmsCache.exp = Date.now() + 5 * 60 * 1000;
  }

  private async getCasinoGame(gameId: string): Promise<SoftswissCmsGame> {
    const cv = this.getCacheVersion();
    const { data } = await this.cmsClient
      .get<SoftswissCmsGameResponse>(`/cdn/stories/casino/games/${gameId}`, {
        params: { cv },
      })
      .catch((err) => {
        const { message } = err;
        throw new RpcError('Game not found', { code: 404, message, description: 'Game not found' });
      });
    if (!cv) this.updateCacheVersion(data.cv);
    return data.story;
  }
  async createCasinoSession(input: CreateCasinoSessionInput): Promise<SoftswissSession> {
    const { game, userId, balance, currencyCode, gameCurrencyCode, session, profile, isDemo } =
      input;
    const { dateOfBirth } = profile;

    this.logger.debug(
      `Create casino session: ${game} for user ${userId}. Currencies: ${currencyCode}/${gameCurrencyCode}`,
    );

    const payload = {
      casino_id: this.casinoId,
      game,
      currency: gameCurrencyCode,
      locale: session.locale,
      ip: session.ip,
      balance,
      client_type: session.client,
      urls: {
        deposit_url: input.urls.deposit,
        return_url: input.urls.return,
      },
      jurisdiction: session.country,
      user: {
        id: `${userId}_${currencyCode}_${gameCurrencyCode}`,
        email: profile.email,
        firstname: profile.firstName,
        lastname: profile.lastName,
        nickname: profile.userName,
        city: profile.city,
        country: session.country,
        date_of_birth: dateOfBirth ? dayjs(dateOfBirth).format('YYYY-MM-DD') : '',
        gender: profile.gender,
        registered_at: dayjs(profile.registeredAt).format('YYYY-MM-DD'),
      },
    };

    const buffer = Buffer.from(JSON.stringify(payload));
    const signature = this.generateSignature(buffer);
    const endpoint = isDemo ? '/demo' : '/sessions';

    const { data } = await this.softswissClient.post<SoftswissSession>(endpoint, buffer, {
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Sign': signature,
      },
    });

    return data;
  }

  async createCasinoSessionLink(
    input: CreateCasinoSessionInput,
  ): Promise<CreateCasinoSessionResponse> {
    const data = await this.createCasinoSession(input);

    const link = SoftswissComponent.pickCasinoGameLink(data);
    if (!link) {
      this.logger.warn(`Empty ${input.game} game session: ${JSON.stringify(data)}`);
      throw new Error('Game is unavailable');
    }
    return { link };
  }

  async getFreeSpins(request: SoftswissFreespinIssueInput): Promise<void> {
    const {
      games,
      currencyCode,
      gameCurrencyCode,
      freespinsQuantity,
      validUntil,
      userId,
      issueId,
      profile,
    } = request;
    const { dateOfBirth } = profile;
    this.logger.debug(
      `Get free spins for user ${userId}. Currencies: ${currencyCode}. Game: ${games.join(', ')}`,
    );

    const payload = {
      casino_id: this.casinoId,
      issue_id: issueId,
      games,
      // games: ['softswiss:AlienFruits'],
      freespins_quantity: freespinsQuantity,
      valid_until: validUntil,
      currency: currencyCode,
      user: {
        // id: `${userId}_${currencyCode}_${gameCurrencyCode}`,
        id: `${userId}`,
        // id: `${userId}_${currencyCode}_${gameCurrencyCode}`,
        email: profile.email,
        firstname: profile.firstName,
        lastname: profile.lastName,
        nickname: profile.userName,
        city: profile.city,
        country: profile.country,
        date_of_birth: dateOfBirth,
        gender: profile.gender,
        registered_at: profile.registeredAt,
      },
      // issue_id: 'iii3746',
      // currency: 'EUR',
      // games: ['softswiss:AlienFruits'],
      // valid_until: '2016-01-18T20:03:19Z',
      // bet_level: 3,
      // freespins_quantity: 10,
      // user: {
      //   id: '550e8400-e29b-41d4-a716-446655440000',
      //   email: 'user@example.com',
      //   firstname: 'John',
      //   lastname: 'Doe',
      //   nickname: 'spinmaster',
      //   city: 'Berlin',
      //   country: 'DE',
      //   date_of_birth: '1980-12-26',
      //   gender: 'm',
      //   registered_at: '2018-10-11',
      // },
    };

    console.log(payload);

    const buffer = Buffer.from(JSON.stringify(payload));
    const signature = this.generateSignature(buffer);
    const endpoint = '/freespins/issue';

    await this.softswissClient
      .post(endpoint, buffer, {
        headers: {
          'Content-Type': 'application/json',
          'X-Request-Sign': signature,
        },
      })
      .catch((err) => {
        this.logger.error(`Failed to issue free spins: ${err.message}`);
        throw err;
      });
  }

  async cancelFreeSpins(request: SoftswissFreespinCancelInput): Promise<void> {
    const { issueId } = request;
    this.logger.debug(`Cancel free spins issue ${issueId}`);
    const payload = { casino_id: this.casinoId, issue_id: issueId };
    const buffer = Buffer.from(JSON.stringify(payload));
    const signature = this.generateSignature(buffer);
    const endpoint = '/freespins/cancel';

    await this.softswissClient.post(endpoint, buffer, {
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Sign': signature,
      },
    });
  }

  static convertRequest(request: SoftswissRequest): CasinoRequest {
    const { actions, currency, ...other } = request;
    const converted = mapKeys(other, (v, k) => camelCase(k)) as unknown as CasinoRequest;
    const [userId, walletCurrencyCode] = converted.userId.split('_');
    converted.userId = userId;
    converted.walletCurrencyCode = walletCurrencyCode;
    converted.gameCurrencyCode = currency;
    if (actions) {
      converted.actions = actions.map((action) =>
        mapKeys(action, (v, k) => camelCase(k)),
      ) as unknown as CasinoAction[];
    }
    return converted;
  }

  static convertResponse(response: CasinoResponse): SoftswissResponse {
    const { transactions, ...other } = response;
    const converted = mapKeys(other, (v, k) => snakeCase(k)) as unknown as SoftswissResponse;
    if (transactions) {
      converted.transactions = transactions.map((tx) =>
        mapKeys(tx, (v, k) => snakeCase(k)),
      ) as unknown as SoftswissTransaction[];
    }
    return converted;
  }

  static convertError(err: unknown): SoftswissError {
    const errorDetails: RpcErrorDetails = (err instanceof RpcError &&
      (err as RpcError).details) || {
      message: 'Unknown error',
      code: 500,
      description: '',
    };
    const error: { status: number; message: string } =
      SoftswissErrorsMap[errorDetails.code] ?? SoftswissErrorsMap[500];
    const body: SoftswissErrorBody = {
      code: errorDetails.code,
      message: errorDetails.message,
      description: errorDetails.description,
    };
    if (!isNil(errorDetails.balance)) {
      body.balance = errorDetails.balance;
    }
    return {
      status: error.status,
      body,
    };
  }

  static convertCmsResponse(response: SoftswissCmsGamesResponse): SoftswissGame[] {
    return response.stories.map(
      (cmsGame) =>
        ({
          id: cmsGame.content.identifier,
          name: cmsGame.name,
          enabled: cmsGame.content.enabled,
          bonusEnabled: cmsGame.content.bonusEnabled ?? false,
          isLive: cmsGame.content.isLive ?? false,
          portraitImage: cmsGame.content.portrait_image?.filename ?? null,
        }) as SoftswissGame,
    );
  }

  static pickCasinoGameLink(session: SoftswissSession): string | null {
    const {
      launch_options: { game_url, desktop_url, mobile_url, client_type },
    } = session;
    if (game_url) return game_url;
    const link = client_type === 'mobile' ? mobile_url : desktop_url;
    return link ?? null;
  }
}
