import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/common/rabbitmq/rabbitmq.types';
import { VykingCommands } from '@bsgg/constants/betswap';
import { VYKING_REQUEST } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';
import Axios, { AxiosInstance } from 'axios';
import { FastifyReply, FastifyRequest } from 'fastify';

import config from '../../config';
import { RedisComponent } from '../common/redis';
import { VykingComponentInterface } from './vyking.component interface';
import {
  CommonErrorResponse,
  PlayerTokenInput,
  PlayerTokenResponse,
  PostrequestValidationInput,
  RegisterUserInput,
  RegisterUserResponse,
} from './vyking.types';

export class VykingComponent implements VykingComponentInterface {
  private readonly rabbitmq: RabbitmqComponent;
  private readonly logger: Logger;
  private readonly axios: AxiosInstance;
  private readonly partnerId: number;
  private readonly redis: RedisComponent;

  constructor(rabbitmq: RabbitmqComponent, redis: RedisComponent) {
    this.logger = new Logger('Vyking');
    this.redis = redis;
    this.rabbitmq = rabbitmq;
    this.partnerId = config.get('vyking.partner_id');
    this.axios = Axios.create({
      baseURL: config.get('vyking.endpoint'),
      headers: {
        'X-API-KEY': config.get('vyking.api_key'),
      },
    });
  }

  async init() {
    await this.rabbitmq.setup(VYKING_REQUEST);
    await this.rabbitmq.consume(VYKING_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;
      if (!replyTo) {
        this.logger.warn(`Message ${cmd}(${id}) with no replyTo skipped`);
        return;
      }
      this.logger.info(`Incoming rpc call ${cmd}(${id})`);
      const data = await this.handleMessage(payload)
        .then((data) => {
          this.logger.debug(`Message ${cmd}(${id}) handled`);
          return data;
        })
        .catch((error) => {
          this.logger.info(`Message handle error: ${error.message}`);
          return { error: error.message };
        });
      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(`Response on ${cmd}(${id}) published to ${replyTo}`);
    });
    this.logger.info('RPC server is up and running');
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown | Error> {
    switch (payload.cmd) {
      case VykingCommands.RegisterUser:
        return await this.registerUser(payload);
      case VykingCommands.playerToken:
        return await this.playerToken(payload);
      default:
        throw new Error(`Unknown command ${payload.cmd}`);
    }
  }

  async registerUser(
    payload: RpcMessagePayload,
  ): Promise<RegisterUserResponse | CommonErrorResponse> {
    const data = payload.data as RegisterUserInput;
    const response = await this.axios.post('/player/add', {
      requestId: payload.id,
      partnerId: this.partnerId,
      screenName: data.screenName,
      playerTypeId: data.playerTypeId,
    });

    return response.data;
  }

  async playerToken(
    payload: RpcMessagePayload,
  ): Promise<PlayerTokenResponse | CommonErrorResponse> {
    const data = payload.data as PlayerTokenInput;
    const response = await this.axios.post('/player/token ', {
      requestId: payload.id,
      playerId: +data.playerId,
    });

    return response.data;
  }

  async authMiddleware(request: FastifyRequest, reply: FastifyReply) {
    const logger = new Logger('Vyking.authMiddleware');
    const apiKey = request.headers['x-api-key'];
    const body = ({ body: request.body } as PostrequestValidationInput).body;
    const vykingUrl = config.get('vyking.ip_address');
    const disableWhitelisting = config.get('vyking.disable_whitelisting');

    if (!disableWhitelisting && request.ip !== vykingUrl) {
      reply.code(401).send({ id: body.id, error: {} });
      logger.warn(`Request [id: ${body.id}] from ip: ${request.ip} blocked. IP not in whitelist.`);
    }

    if (!apiKey) {
      reply.code(400).send({ id: body.id, error: {} });
      logger.warn(`Request [id: ${body.id}] from ip: ${request.ip} blocked. Empty api-key.`);
    }

    if (apiKey !== config.get('api_key_for_viking')) {
      reply.code(401).send({ id: body.id, error: {} });
      logger.warn(
        `Request [id: ${body.id}] from ip: ${request.ip} blocked. Incorrect api-key (${apiKey}).`,
      );
    }
  }

  async preRequestValidation(request: FastifyRequest, reply: FastifyReply) {
    // TODO: Disabled cause of clustering error (MOVED)
    // const body = ({ body: request.body } as PostrequestValidationInput).body;
    // const response = ((await this.redis.get(body.id)) as PostrequestValidationInput)?.response;
    // if (response) {
    //   reply.code(200).send(response);
    // }
  }

  async postRequestValidation({ body, response }: PostrequestValidationInput): Promise<boolean> {
    // TODO: Disabled cause of clustering error (MOVED)
    // const requestId = body.id;
    // await this.redis.set(requestId, { body, response }, true, 86400); // key expires in 24 hours (86400 seconds).
    return true;
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    switch (payload.cmd) {
      case VykingCommands.RegisterUser:
        return await this.registerUser(payload);
      case VykingCommands.playerToken:
        return await this.playerToken(payload);
      default:
        throw new Error(`Unknown command ${payload.cmd}`);
    }
  }
}
