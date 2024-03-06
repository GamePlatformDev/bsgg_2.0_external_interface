import {
  IncomingMessage,
  IncomingRpcMessage,
  OutcomingMessage,
  RabbitmqComponent,
  RpcError,
  RpcMessagePayload,
  SetupOptions,
} from '@bsgg/components/common/rabbitmq';
import { EXTERNAL_REQUEST } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { RpcComponentInterface } from './rpc.component.interface';
import { RpcCommand, RpcErrorResponse } from './rpc.types';
import { isEnumMember } from './rpc.utils';

const isRpcCommand = isEnumMember(RpcCommand);

export class RpcComponent implements RpcComponentInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly handlers: { [cmd: string]: (data: unknown) => Promise<unknown> } = {};

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('RPC');
    this.rabbitmq = rabbitmq;
  }

  async init() {
    await this.rabbitmq.setup(EXTERNAL_REQUEST);
    await this.rabbitmq.consume(EXTERNAL_REQUEST, async (message: IncomingMessage) => {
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
          this.logger.warn(`Message handle error: ${error.message}`);
          const response: RpcErrorResponse = { error: error?.message, details: null };
          if (error instanceof RpcError) {
            response.details = (error as RpcError).details;
          }
          return response;
        });
      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
    });
    this.logger.info('RPC server is up and running');
  }

  registerHandler(cmd: RpcCommand, handler: (data: unknown) => Promise<unknown>) {
    if (this.handlers[cmd]) {
      this.logger.error(`Handler for ${cmd} is already registered`);
      return;
    }
    this.handlers[cmd] = handler;
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    const { cmd } = payload;
    if (!isRpcCommand(cmd)) {
      throw new Error(`Unknown command ${cmd}`);
    }
    const handler = this.handlers[cmd];
    if (!handler) {
      throw new Error(`Handler for command ${payload.cmd} was not registered`);
    }
    return await handler(payload.data);
  }

  async publish(setup: SetupOptions, payload: OutcomingMessage, replyTo: string): Promise<unknown> {
    return this.rabbitmq.rpc(setup, payload, replyTo);
  }
}
