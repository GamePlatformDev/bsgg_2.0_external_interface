import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import { IncomingRpcMessage } from '@bsgg/components/rabbitmq/rabbitmq.types';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { BETSWAP_REQUEST, BETSWAP_RESPONSE } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { BetswapComponentInterface } from './betswap.component.interface';
import {
  CreditUserInput,
  CreditUserResponse,
  DebitUserInput,
  DebitUserResponse,
  GetUserBalanceInput,
  GetUserBalanceResponse,
} from './betswap.types';

export class BetswapComponent implements BetswapComponentInterface {
  private readonly rabbitmq: RabbitmqComponent;
  private readonly logger: Logger;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Betswap');
    this.rabbitmq = rabbitmq;
  }

  async init(): Promise<void> {
    await this.rabbitmq.setup(BETSWAP_REQUEST);
    await this.rabbitmq.setup(BETSWAP_RESPONSE);

    await this.rabbitmq.consume(BETSWAP_RESPONSE, async (message) => {
      const { id, cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`Response received for ${cmd}(${id})`);
    });
    this.logger.info('RPC client is up and running');
  }

  async getUserBalance(input: GetUserBalanceInput): Promise<GetUserBalanceResponse> {
    return Promise.resolve({ vykingId: 123, balance: 5 });
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.GetUserBalance,
        data: {
          vykingId: input.vykingId,
        },
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: GetUserBalanceResponse };
    return data;
  }

  async debitUser(input: DebitUserInput): Promise<DebitUserResponse> {
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.UpdateUserBalance,
        data: {
          type: 'Debit',
          purpose: input.type,
          vykingId: input.vykingId,
          amount: input.amount,
        },
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: DebitUserResponse };
    return data;
  }

  async creditUser(input: CreditUserInput): Promise<CreditUserResponse> {
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.UpdateUserBalance,
        data: {
          type: 'Credit',
          purpose: input.type,
          vykingId: input.vykingId,
          amount: input.amount,
        },
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: CreditUserResponse };
    return data;
  }
}
