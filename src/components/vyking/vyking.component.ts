import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import { VykingCommands } from '@bsgg/constants/betswap';
import { VYKING_REQUEST } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';
import Axios, { AxiosInstance } from 'axios';
import config from '../../config';
import { VykingComponentInterface } from './vyking.component interface';
import { CommonErrorResponse, PlayerTokenInput, PlayerTokenResponse, RegisterUserInput, RegisterUserResponse } from './vyking.types';

export class VykingComponent implements VykingComponentInterface {
  private readonly rabbitmq: RabbitmqComponent;
  private readonly logger: Logger;
  private readonly axios: AxiosInstance;
  private readonly partnerId: Number;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Vyking');
    this.rabbitmq = rabbitmq;
    this.partnerId = config.get('vyking.partner_id')
    this.axios = Axios.create({
      baseURL: config.get('vyking.endpoint'),
      headers: {
        'X-API-KEY': config.get('vyking.api_key')
      }
    })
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

  async registerUser(payload: RpcMessagePayload): Promise<RegisterUserResponse | CommonErrorResponse> {
    const data = payload.data as RegisterUserInput
    const response = await this.axios.post('/player/add', {
      requestId: payload.id,
      partnerId: this.partnerId,
      screenName: data.screenName,
      playerTypeId: data.playerTypeId
    })

    return response.data;
  }

  async playerToken(payload: RpcMessagePayload): Promise<PlayerTokenResponse | CommonErrorResponse> {
    const data = payload.data as PlayerTokenInput
    const response = await this.axios.post('/player/token ', {
      requestId: payload.id,
      playerId: +data.playerId
    })

    return response.data;
  }
}
