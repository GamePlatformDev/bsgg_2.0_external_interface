import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import {
  ConsumeHandler,
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/common/rabbitmq/rabbitmq.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';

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

  constructor(private readonly rabbitmq: RabbitmqComponent) {
    this.secretKey = config.get('sumsub.secretKey');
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
