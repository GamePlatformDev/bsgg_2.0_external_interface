import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import {
  ConsumeHandler,
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/common/rabbitmq/rabbitmq.types';
import {
  FAST_TRACK_RESPONSE_INTERNAL,
  FASTrackRpcCommands,
} from '@bsgg/components/fast-track/fast-track.constants';
import { FastTrackInterface } from '@bsgg/components/fast-track/fast-track.interface';
import {
  ReconciliationField,
  ReconciliationResponse,
  UpdateUserConsentsResponse,
  UserBlock,
  UserConsent,
  UserDetails,
} from '@bsgg/components/fast-track/fast-track-types';
import { BETSWAP_REQUEST } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

interface RpcResponse<T> {
  data: T;
}

export class FastTrackComponent implements FastTrackInterface {
  private readonly logger = new Logger('Fast-Track');

  constructor(private readonly rabbitmq: RabbitmqComponent) {}

  /**
   * Initializes the FastTrack component by setting up the RabbitMQ queue and consumer.
   * @returns A promise that resolves when initialization is complete.
   */
  async init(): Promise<void> {
    await this.rabbitmq.setup(FAST_TRACK_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(
      FAST_TRACK_RESPONSE_INTERNAL,
      this.handleInternalResponse.bind(this),
    );
    this.logger.info('FastTrack RPC server is up and running');
  }

  /**
   * Handles incoming messages from the internal response queue.
   * @param message - The incoming message to be processed.
   */
  private handleInternalResponse: ConsumeHandler = async (
    message: IncomingMessage,
  ): Promise<void> => {
    if (this.isRpcMessage(message)) {
      this.logger.debug(`[FastTrack]: Response received for ${message.payload.cmd}`);
    } else {
      this.logger.warn('[FastTrack]: Received non-RPC message in internal response');
    }
  };

  /**
   * Type guard to check if a message is an RPC message.
   * @param message - The message to be checked.
   * @returns True if the message is an RPC message, false otherwise.
   */
  private isRpcMessage(message: IncomingMessage): message is IncomingRpcMessage {
    return 'cmd' in (message.payload as RpcMessagePayload);
  }

  /**
   * Sends an RPC request to the FastTrack worker.
   * @param cmd - The RPC command to be executed.
   * @param data - The data to be sent with the command.
   * @returns A promise that resolves with the response data from the worker.
   */
  private async sendRpcRequest<T>(
    cmd: FASTrackRpcCommands,
    data: Record<string, unknown>,
  ): Promise<T> {
    this.logger.info(`Sending RPC request: ${cmd}`);
    const response = (await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      { cmd, data },
      FAST_TRACK_RESPONSE_INTERNAL.queue,
    )) as RpcResponse<T>;
    return response.data;
  }

  /**
   * Retrieves user details for a given user ID.
   * @param userId - The ID of the user to retrieve details for.
   * @returns A promise that resolves with the user details or null if not found.
   */
  public async getUserDetails({ userId }: { userId: string }): Promise<UserDetails | null> {
    return this.sendRpcRequest<UserDetails | null>(FASTrackRpcCommands.GetUserDetails, { userId });
  }

  /**
   * Retrieves user blocks for a given user ID.
   * @param userId - The ID of the user to retrieve blocks for.
   * @returns A promise that resolves with the user blocks or null if not found.
   */
  public async getUserBlocks({ userId }: { userId: string }): Promise<UserBlock | null> {
    return this.sendRpcRequest<UserBlock | null>(FASTrackRpcCommands.GetUserBlocks, { userId });
  }

  /**
   * Retrieves user consents for a given user ID.
   * @param userId - The ID of the user to retrieve consents for.
   * @returns A promise that resolves with an array of user consents.
   */
  public async getUserConsents({ userId }: { userId: string }): Promise<UserConsent[]> {
    return this.sendRpcRequest<UserConsent[]>(FASTrackRpcCommands.GetUserConsents, { userId });
  }

  /**
   * Updates user consents for a given user ID.
   * @param userId - The ID of the user to update consents for.
   * @param consents - An array of user consents to be updated.
   * @returns A promise that resolves with the update response.
   */
  public async updateUserConsents({
    userId,
    consents,
  }: {
    userId: string;
    consents: UserConsent[];
  }): Promise<UpdateUserConsentsResponse> {
    return this.sendRpcRequest<UpdateUserConsentsResponse>(FASTrackRpcCommands.UpdateUserConsents, {
      userId,
      consents,
    });
  }

  /**
   * Retrieves users with specified status or consent for reconciliation between platform and FT CRM.
   * Used for verification purposes only - does not trigger any events or lifecycle changes.
   *
   * @param field - Type of data to reconcile (e.g., 'blocked', 'consent_email')
   * @returns User IDs and timestamp, or error message with empty users array
   */
  public async getReconciliation(field: ReconciliationField): Promise<ReconciliationResponse> {
    try {
      return await this.sendRpcRequest<ReconciliationResponse>(
        FASTrackRpcCommands.GetReconciliation,
        { field },
      );
    } catch (error) {
      this.logger.error('Error in reconciliation request', error);
      return {
        users: [],
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }
}
