import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import { VykingCommands } from '@bsgg/constants/betswap';
import { VYKING_REQUEST } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

export class VykingComponent {
  private readonly rabbitmq: RabbitmqComponent;
  private readonly logger: Logger;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Vyking');
    this.rabbitmq = rabbitmq;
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

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    switch (payload.cmd) {
      case VykingCommands.RegisterUser:
        return this.registerUser;
      default:
        throw new Error(`Unknown command ${payload.cmd}`);
    }
  }

  private async registerUser() {
    return Promise.resolve({ vykingId: 123 });
  }
}
