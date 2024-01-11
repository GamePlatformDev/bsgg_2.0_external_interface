import { BITBLOX_REQUEST, BITBLOX_RESPONSE } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { BetswapComponent } from '../betswap';
import { IncomingRpcMessage, RabbitmqComponent } from '../common/rabbitmq';
import { RpcCommand } from '../common/rpc';
import { BitbloxInterface } from './bitblox.interface';
import {
  BitbloxUpdateTransactionInput,
  BitbloxUpdateTransactionResponse,
  BitbloxUserResponse,
} from './bitblox.types';

export class BitbloxComponent implements BitbloxInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly betswap: BetswapComponent;

  constructor(rabbitmq: RabbitmqComponent, betswap: BetswapComponent, config) {
    this.rabbitmq = rabbitmq;
    this.betswap = betswap;
    this.logger = new Logger('Bitblox');
    this.config =
  }

  async init() {
    await this.rabbitmq.setup(BITBLOX_REQUEST);
    await this.rabbitmq.setup(BITBLOX_RESPONSE);
    await this.rabbitmq.consume(BITBLOX_RESPONSE, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Bitblox]: Response received for ${cmd}`);
    });
    this.logger.info('RPC server is up and running');
  }

  async user(authToken: string): Promise<BitbloxUserResponse> {
    const user = await this.rabbitmq.rpc(
      BITBLOX_REQUEST,
      {
        cmd: RpcCommand.GetBitbloxUser,
        data: authToken,
      },
      BITBLOX_RESPONSE.queue,
    );
    return user as BitbloxUserResponse;
  }

  async updateTransaction(
    input: BitbloxUpdateTransactionInput,
  ): Promise<BitbloxUpdateTransactionResponse> {
    const transaction = await this.rabbitmq.rpc(
      BITBLOX_REQUEST,
      {
        cmd: RpcCommand.CreateBitbloxTransaction,
        data: {
          ...input,
        },
      },
      BITBLOX_RESPONSE.queue,
    );
    return transaction as BitbloxUpdateTransactionResponse;
  }
}
