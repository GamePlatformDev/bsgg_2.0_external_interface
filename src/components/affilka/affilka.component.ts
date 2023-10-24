import { AffilkaInterface } from '@bsgg/components/affilka/affilka.interface';
import { ActivityReport, AffilkaUser, User } from '@bsgg/components/affilka/affilka.types';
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

      let data: unknown;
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

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(payload.data);
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }

  /**
   * The function `exportPlayers` exports a list of users to an API in a specific format and returns a boolean indicating
   * whether the export was successful or not.
   * @param {User[]} users - An array of User objects. Each User object represents a player and contains the following
   * properties:
   * @returns The function `exportPlayers` returns a Promise that resolves to a boolean value.
   */
  public async exportPlayers(users: User[]): Promise<number> {
    if (!users.length) {
      return 0;
    }

    // Map users to the format expected by the API.
    const affilkaUsers: AffilkaUser[] = users.map((user) => ({
      tag: user.affiliateSlug,
      email: user.email || `${user.id}@betswap.fake.gg`,
      user_id: user.id,
      first_name: user.firstName || '',
      last_name: user.lastName || '',
      nickname: user.userName || '',
      gender: 'm',
      country: user.country,
      language: 'en-US',
      sign_up_at: user.createdAt.toString(),
      duplicate: false,
    }));

    try {
      const payload = { players: affilkaUsers };
      const response = await this.apiClient.post('v1/players', JSON.stringify(payload));

      if (response.status === 200) {
        this.logger.info(
          `Successfully exported players. Response: ${JSON.stringify(response.data)}`,
        );
        return 1;
      } else {
        this.logger.error(
          `Failed to export players. Response: ${response.status}-${response.statusText}`,
        );
        return 0;
      }
    } catch (error) {
      this.logger.error(
        `An error occurred while exporting players: ${(error as Error).toString()}`,
      );
      return 0;
    }
  }

  /**
   * The function exports player activities by sending a POST request to the 'v1/activity' endpoint with the provided
   * payload, and logs the response and any errors.
   * @param {ActivityReport} payload - The `payload` parameter is of type `ActivityReport`. It is an object that contains
   * the data to be exported.
   * @returns a number. If the try block is successful, it will return 1. If there is an error (caught in the catch block),
   * it will return 0.
   */
  private async exportPlayerActivities(payload: ActivityReport) {
    try {
      const data = JSON.stringify(payload);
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
}
