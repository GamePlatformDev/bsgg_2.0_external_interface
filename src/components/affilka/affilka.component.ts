import { AffilkaInterface } from '@bsgg/components/affilka/affilka.interface';
import { AffilkaUser, User } from '@bsgg/components/affilka/affilka.types';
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
  AFFILKA_RESPONSE_INTERNAL,
  AffilkaRpcCommands,
} from './affilka.constants';

export class AffilkaComponent implements AffilkaInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private secretKey: string;

  private commandHandlers = {
    [AffilkaRpcCommands.AffilkaExportPlayers]: this.exportPlayers,
    [AffilkaRpcCommands.AffilkaExportPlayerActivities]: this.exportPlayerActivities,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Affilka');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('affilka.apiKey');
    this.secretKey = config.get('affilka.privateKey');

    this.apiClient = axios.create({
      baseURL: config.get('affilka.baseURL'),
    });

    // this.apiClient.interceptors.request.use((request) => {
    //   console.log('Starting Request', JSON.stringify(request, null, 2));
    //   return request;
    // });
    // this.apiClient.interceptors.response.use((response) => {
    //   console.log('Response:', JSON.stringify(response, null, 2));
    //   return response;
    // });

    // Add a request interceptor
    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        config.headers['Content-Type'] = 'application/json';
        config.headers['X-Authorization-Sign'] = crypto
          .createHmac('sha512', this.secretKey)
          .update(config.data)
          .digest('hex');
        config.headers['X-Authorization-Key'] = this.apiKey;
      }

      return config;
    });
    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    });
  }

  async init() {
    await this.rabbitmq.setup(AFFILKA_REQUEST);
    await this.rabbitmq.setup(AFFILKA_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(AFFILKA_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`Response received for ${cmd}`);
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

  private async exportPlayers(users: User[]) {
    if (users.length == 0) {
      return 0;
    }
    const affilkaUsers: AffilkaUser[] = Object.keys(users)
      .map((id) => users[id] as User)
      .map((u) => {
        return {
          tag: u.affiliateSlug,
          email: u.email || `${u.id}@betswap.fake.gg`,
          user_id: u.id,
          first_name: u.firstName || '',
          last_name: u.lastName || '',
          nickname: u.userName || '',
          gender: 'm',
          country: u.country,
          language: 'en-US',
          sign_up_at: u.createdAt.toString(),
          duplicate: false,
        };
      });

    try {
      const payload = {
        players: affilkaUsers,
      };
      const response = await this.apiClient.post('v1/players', JSON.stringify(payload));
      this.logger.info(
        `Response[${response.status}-${response.statusText}], data: ${JSON.stringify(
          response.data,
        )}`,
      );
      return 1;
    } catch (e) {
      this.logger.info(e);
      return 0;
    }
  }

  private async exportPlayerActivities(payload: any) {
    try {
      const data = JSON.stringify(payload.userActivity);
      this.logger.debug(data);
      const response = await this.apiClient.post('v1/activity', data);
      this.logger.info(
        `Response[${response.status}-${response.statusText}], data: ${JSON.stringify(
          response.data,
        )}`,
      );
      return 1;
    } catch (e) {
      this.logger.info(e);
      return 0;
    }
  }

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown | Error> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(payload.data);
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }
}
