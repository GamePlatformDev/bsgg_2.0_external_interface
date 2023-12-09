import crypto from 'node:crypto';

import { BetswapComponent, CasinoAction } from '@bsgg/components/betswap';
import { CasinoRequest, CasinoResponse } from '@bsgg/components/betswap/betswap.types';
import { RpcError, RpcErrorDetails } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { SoftswissErrorsMap } from '@bsgg/components/softswiss/softswiss.constants';
import { Logger } from '@bsgg/lib/logger';
import { doWhilst } from 'async';
import axios, { AxiosInstance } from 'axios';
import { FastifyReply, FastifyRequest } from 'fastify';
import { camelCase, isNil, mapKeys, snakeCase } from 'lodash';

import { SoftswissComponentInterface } from './softswiss.component interface';
import {
  PostRequestValidationInput,
  SoftswissCmsResponse,
  SoftswissComponentConfig,
  SoftswissError,
  SoftswissErrorBody,
  SoftswissGame,
  SoftswissRequest,
  SoftswissResponse,
  SoftswissTransaction,
} from './softswiss.types';

export class SoftswissComponent implements SoftswissComponentInterface {
  private readonly logger: Logger;
  private readonly secretKey: string;
  private readonly betswap: BetswapComponent;
  private readonly cmsClient: AxiosInstance;

  constructor(config: SoftswissComponentConfig, betswap: BetswapComponent, rpc: RpcComponent) {
    this.logger = new Logger('SoftswissAdapter');
    this.betswap = betswap;

    this.secretKey = config.secretKey;

    this.cmsClient = axios.create({
      baseURL: 'https://api.storyblok.com/v2',
      params: { token: config.cmsToken },
    });

    rpc.registerHandler(RpcCommand.GetCasinoGames, () => {
      return this.getCasinoGames().catch((err) => {
        console.log(err);
        throw err;
      });
    });
  }

  async processPlay(request: SoftswissRequest): Promise<SoftswissResponse | SoftswissError> {
    const casinoRequest = SoftswissComponent.convertRequest(request);
    console.log('request', casinoRequest);
    try {
      const response = await this.betswap.processCasinoRequest(casinoRequest);
      console.log('response', response);
      return SoftswissComponent.convertResponse(response);
    } catch (err) {
      console.log(err);
      return SoftswissComponent.convertError(err);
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
    const initial = await this.cmsClient.get('/cdn/stories', {
      params: { content_type: 'game', version: 'published', per_page: 1 },
    });

    const total = +(initial.headers.total ?? 0);
    const { cv } = initial.data as SoftswissCmsResponse;
    if (!total) throw new Error('Total header is missing from response');
    const totalPages = Math.ceil(total / perPage);

    let page = 0;
    let casinoGames: SoftswissGame[] = [];
    await doWhilst(
      async () => {
        this.logger.debug(`Fetching casino games page #${page}`);
        const response = await this.cmsClient.get('/cdn/stories', {
          params: {
            content_type: 'game',
            version: 'published',
            sort_by: 'position:desc',
            page,
            per_page: perPage,
            cv,
          },
        });
        const { data } = response as { data: SoftswissCmsResponse };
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

  async preRequestValidation(request: FastifyRequest, reply: FastifyReply) {
    // const body = ({ body: request.body } as PostRequestValidationInput).body;
    // const response = ((await this.redis.get(body.id)) as PostRequestValidationInput)?.response;
    // if (response) {
    //   reply.code(200).send(response);
    // }
  }

  async postRequestValidation({ body, response }: PostRequestValidationInput): Promise<boolean> {
    return true;
    // const requestId = body.game_id;
    // await this.redis.set(requestId, { body, response }, true, 86400); // key expires in 24 hours (86400 seconds).
    // return true;
  }

  static convertRequest(request: SoftswissRequest): CasinoRequest {
    const { actions, ...other } = request;
    const converted = mapKeys(other, (v, k) => camelCase(k)) as unknown as CasinoRequest;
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

  static convertCmsResponse(response: SoftswissCmsResponse): SoftswissGame[] {
    return response.stories.map(
      (cmsGame) =>
        ({
          id: cmsGame.content.identifier,
          name: cmsGame.name,
          enabled: cmsGame.content.enabled,
          bonusEnabled: cmsGame.content.bonusEnabled ?? false,
        }) as SoftswissGame,
    );
  }
}
