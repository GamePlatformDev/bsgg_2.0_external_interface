import { AffilkaInterface } from '@bsgg/components/affilka/affilka.interface';
import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';

import {
  AFFILKA_REQUEST,
  AFFILKA_REQUEST_WORKER,
  AFFILKA_RESPONSE_INTERNAL,
  AffilkaRpcCommands,
} from './affilka.constants';

export class AffilkaComponent implements AffilkaInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private secretKey: string;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Affilka');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('affilka.apiKey');
    this.secretKey = config.get('affilka.secretKey');

    this.apiClient = axios.create({
      baseURL: config.get('astroPay.baseURL'),
    });

    // Add a request interceptor
    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        // Add the calculated value as a header
        config.headers['Signature'] = crypto
          .createHmac('sha512', this.secretKey)
          .update(JSON.stringify(config.data))
          .digest('hex');
        // Add the API-KEY as a header
        config.headers['Merchant-Gateway-Api-Key'] = this.apiKey;
      }

      return config;
    });
    // Object.keys(this.commandHandlers).forEach((key) => {
    //   this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    // });
  }

  async init() {
    await this.rabbitmq.setup(AFFILKA_REQUEST);
    await this.rabbitmq.setup(AFFILKA_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(AFFILKA_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Affilka]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(AFFILKA_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;

      if (!replyTo) {
        this.logger.warn(this.logMessage(cmd, id, 'with no replyTo skipped'));
        return;
      }

      this.logger.info(this.logMessage(cmd, id, 'Incoming rpc call'));

      let data: unknown | Error;
      try {
        data = await this.handleMessage(payload);
        this.logger.debug(this.logMessage(cmd, id, 'handled'));
      } catch (error) {
        this.logger.info(`Message handle error: ${(error as Error).message}`);
        data = { error: (error as Error).message };
      }

      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(this.logMessage(cmd, id, `published to ${replyTo}`));
    });

    this.logger.info('RPC server is up and running');
  }

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  private handlerFunction(data) {
    this.logger.info(`Handling: ${data}`);
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown | Error> {
    // const handler = this.commandHandlers[payload.cmd];
    const handler = this.handlerFunction;

    if (handler) {
      return handler(payload.data);
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }
}
