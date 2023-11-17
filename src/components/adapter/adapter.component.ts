import { SoftswissErrorsMap } from '@bsgg/components/adapter/adapter.constants';
import { BetswapComponent } from '@bsgg/components/betswap';
import { CasinoRequest, CasinoResponse } from '@bsgg/components/betswap/betswap.types';
import { RpcError, RpcErrorDetails } from '@bsgg/components/common/rabbitmq';
import { Logger } from '@bsgg/lib/logger';
import { FastifyReply, FastifyRequest } from 'fastify';
import { camelCase, mapKeys, snakeCase } from 'lodash';

import config from '../../config';
import { RedisComponent } from '../common/redis';
import { AdapterComponentInterface } from './adapter.component interface';
import {
  PostRequestValidationInput,
  SoftswissError,
  SoftswissErrorBody,
  SoftswissRequest,
  SoftswissResponse,
} from './adapter.types';

export class AdapterComponent implements AdapterComponentInterface {
  private readonly logger: Logger;
  private readonly redis: RedisComponent;
  private readonly betswap: BetswapComponent;

  constructor(betswap: BetswapComponent, redis: RedisComponent) {
    this.logger = new Logger('SoftswissAdapter');
    this.redis = redis;
    this.betswap = betswap;
  }

  async processPlay(request: SoftswissRequest): Promise<SoftswissResponse | SoftswissError> {
    console.log('process request', request);
    const casinoRequest = AdapterComponent.convertRequest(request);
    console.log('converted', casinoRequest);
    try {
      const response = await this.betswap.processCasinoRequest(casinoRequest);
      console.log('response', response);
      return AdapterComponent.convertResponse(response);
    } catch (err) {
      console.log(err);
      return AdapterComponent.convertError(err);
    }
  }

  async authMiddleware(request: FastifyRequest, reply: FastifyReply) {
    const apiKey = request.headers['x-api-key'];
    const body = ({ body: request.body } as PostRequestValidationInput).body;
    if (!apiKey) {
      // reply.code(400).send({ id: body.id, error: {} });
    }

    if (apiKey !== config.get('adapter.original.apiKey')) {
      // reply.code(401).send({ id: body.id, error: {} });
    }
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
    const converted: CasinoRequest = mapKeys(other, (v, k) => camelCase(k));
    if (actions) {
      converted.actions = actions.map((action) => mapKeys(action, (v, k) => camelCase(k)));
    }
    return converted;
  }

  static convertResponse(response: CasinoResponse): SoftswissResponse {
    const { transactions, ...other } = response;
    const converted: SoftswissResponse = mapKeys(other, (v, k) => snakeCase(k));
    if (transactions) {
      converted.transactions = transactions.map((tx) => mapKeys(tx, (v, k) => snakeCase(k)));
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
    if (errorDetails.balance) {
      body.balance = errorDetails.balance;
    }
    return {
      status: error.status,
      body,
    };
  }
}
