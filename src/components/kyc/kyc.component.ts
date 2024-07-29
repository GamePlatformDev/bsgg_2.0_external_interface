import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import {
  ConsumeHandler,
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/common/rabbitmq/rabbitmq.types';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import config from '@bsgg/config';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';

import {
  KYC_REQUEST,
  KYC_REQUEST_WORKER,
  KYC_RESPONSE_INTERNAL,
  KYCRpcCommands,
} from './kyc.constants';
import { KYCInterface } from './kyc.interface';
import { SumsubWebhookBody } from './kyc.types';

/**
 * KYCComponent handles KYC (Know Your Customer) related operations.
 * It uses RabbitMQ for message queuing and RPC (Remote Procedure Call) communication.
 */
export class KYCComponent implements KYCInterface {
  private readonly logger = new Logger('KYC');
  private readonly secretKey: string;
  private readonly appToken: string;
  private readonly baseURL: string;
  private readonly apiClient: AxiosInstance;
  private readonly levelName: string;
  private readonly accessTokenTtlInSecs: number;

  constructor(
    private readonly rabbitmq: RabbitmqComponent,
    private readonly rpc: RpcComponent,
  ) {
    this.secretKey = config.get('sumsub.secretKey');
    this.appToken = config.get('sumsub.appToken');
    this.baseURL = config.get('sumsub.baseURL');
    this.levelName = config.get('sumsub.levelName');
    this.accessTokenTtlInSecs = config.get('sumsub.accessTokenTtlInSecs');

    this.apiClient = axios.create({ baseURL: this.baseURL });
    this.setupAxiosInterceptors();

    // Register RPC handlers
    this.registerRpcHandlers();
  }

  /**
   * Registers RPC handlers for KYC-related operations.
   * This method sets up the mapping between RPC commands and their corresponding handler methods.
   */
  private registerRpcHandlers(): void {
    this.rpc.registerHandler(RpcCommand.GetSumSubAccessToken, async (data) => {
      return await this.getSumSubAccessToken(
        data as {
          userId: string;
        },
      );
    });
  }

  /**
   * Sets up axios interceptors for request and response handling.
   */
  private setupAxiosInterceptors(): void {
    this.apiClient.interceptors.request.use((config) => {
      const { method, url } = config;
      const ts = Math.floor(Date.now() / 1000);
      const signature = this.generateSignature(method!, url!, config.data);

      config.headers['X-App-Token'] = this.appToken;
      config.headers['X-App-Access-Sig'] = signature;
      config.headers['X-App-Access-Ts'] = ts.toString();

      return config;
    });

    const errorInterceptor = getErrorInterceptor(this.logger);
    this.apiClient.interceptors.response.use((response) => response, errorInterceptor);
  }

  /**
   * Generates a signature for SumSub API requests.
   * @param method - HTTP method
   * @param url - Request URL
   * @param body - Request body (optional)
   * @returns Generated signature
   */
  private generateSignature(method: string, url: string, body: string = ''): string {
    const ts = Math.floor(Date.now() / 1000);
    const signString = ts + method.toUpperCase() + url + (body || '');
    const hmac = crypto.createHmac('sha256', this.secretKey);
    hmac.update(signString);
    return hmac.digest('hex');
  }

  /**
   * Generates a SumSub access token for a given user and level.
   * @param data - Object containing userId
   * @returns Promise resolving to an object with token and userId
   */
  private async getSumSubAccessToken(data: {
    userId: string;
  }): Promise<{ token: string; userId: string }> {
    const { userId } = data;
    const levelName = this.levelName;
    const ttlInSecs = this.accessTokenTtlInSecs;
    const externalActionId = userId;
    const url = `/resources/accessTokens?userId=${encodeURIComponent(userId)}&levelName=${encodeURIComponent(levelName)}&ttlInSecs=${ttlInSecs}&externalActionId=${encodeURIComponent(externalActionId)}`;

    try {
      const response = await this.apiClient.post<{ token: string; userId: string }>(url);
      this.logger.info(
        `Access token generated for user ${userId} with externalActionId ${externalActionId}`,
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error generating access token: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Initializes the KYC component by setting up queues and consumers.
   */
  async init(): Promise<void> {
    await this.setupQueues();
    await this.setupConsumers();
    this.logger.info('KYC RPC server is up and running');
  }

  /**
   * Sets up the required RabbitMQ queues for KYC operations.
   */
  private async setupQueues(): Promise<void> {
    await this.rabbitmq.setup(KYC_REQUEST);
    await this.rabbitmq.setup(KYC_RESPONSE_INTERNAL);
  }

  /**
   * Sets up consumers for handling incoming messages and internal responses.
   */
  private async setupConsumers(): Promise<void> {
    await this.rabbitmq.consume(KYC_RESPONSE_INTERNAL, this.handleInternalResponse.bind(this));
    await this.rabbitmq.consume(KYC_REQUEST, this.handleRequest.bind(this));
  }

  /**
   * Handles internal responses from the KYC worker.
   * @param message - The incoming message
   */
  private handleInternalResponse: ConsumeHandler = async (
    message: IncomingMessage,
  ): Promise<void> => {
    if (this.isRpcMessage(message)) {
      const { cmd } = message.payload;
      this.logger.debug(`[KYC]: Response received for ${cmd}`);
    } else {
      this.logger.warn('[KYC]: Received non-RPC message in internal response');
    }
  };

  /**
   * Handles incoming KYC requests.
   * @param message - The incoming message
   */
  private handleRequest: ConsumeHandler = async (message: IncomingMessage): Promise<void> => {
    if (!this.isRpcMessage(message)) {
      this.logger.warn('[KYC]: Received non-RPC message in request handler');
      return;
    }

    const { payload, replyTo } = message;
    const { id, cmd = '' } = payload;

    if (!replyTo) {
      this.logger.warn(`Message ${cmd}(${id}) with no replyTo skipped`);
      return;
    }

    this.logger.info(`Message ${cmd}(${id}) Incoming rpc call`);

    try {
      const data = await this.processCommand(payload);
      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(`Message ${cmd}(${id}) published to ${replyTo}`);
    } catch (error) {
      this.logger.error(`Message handle error: ${(error as Error).message}`);
      await this.rabbitmq.publish('', replyTo, {
        id,
        cmd,
        data: { error: (error as Error).message },
      });
    }
  };

  /**
   * Type guard to check if a message is an RPC message
   * @param message - The message to check
   */
  private isRpcMessage(message: IncomingMessage): message is IncomingRpcMessage {
    return 'cmd' in (message.payload as RpcMessagePayload);
  }

  /**
   * Processes the incoming command based on its type.
   * @param payload - The RPC message payload
   * @returns The result of the command processing
   */
  private async processCommand(payload: RpcMessagePayload): Promise<unknown> {
    switch (payload.cmd) {
      case KYCRpcCommands.HandleWebhook:
        if (this.isSumsubWebhookBody(payload.data)) {
          return this.handleWebhook(payload.data);
        } else {
          throw new Error('Invalid webhook data');
        }
      default:
        throw new Error(`Unknown command ${payload.cmd}`);
    }
  }

  /**
   * Type guard to check if the data is a SumsubWebhookBody
   * @param data - The data to check
   */
  private isSumsubWebhookBody(data: unknown): data is SumsubWebhookBody {
    return (
      typeof data === 'object' &&
      data !== null &&
      'applicantId' in data &&
      'inspectionId' in data &&
      'correlationId' in data &&
      'externalUserId' in data
    );
  }

  /**
   * Handles incoming webhooks from the KYC provider (e.g., Sumsub).
   * @param webhookBody - The body of the webhook request
   * @returns The result of the webhook processing
   */
  public async handleWebhook(webhookBody: SumsubWebhookBody): Promise<unknown> {
    this.logger.info(`Handling webhook for applicant ${webhookBody.applicantId}`);
    return this.rabbitmq.rpc(
      KYC_REQUEST_WORKER,
      {
        cmd: KYCRpcCommands.WebhookHandler,
        data: webhookBody,
      },
      KYC_RESPONSE_INTERNAL.queue,
    );
  }
}
