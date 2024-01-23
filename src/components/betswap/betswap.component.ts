import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { IncomingRpcMessage } from '@bsgg/components/common/rabbitmq/rabbitmq.types';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { BETSWAP_REQUEST, BETSWAP_RESPONSE } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { BetswapComponentInterface } from './betswap.component.interface';
import { CasinoRequest, CasinoResponse } from './betswap.types';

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

  private sendRequest(cmd: BetswapCommands, data: unknown) {
    return this.rabbitmq.rpc(BETSWAP_REQUEST, { cmd, data }, BETSWAP_RESPONSE.queue);
  }

  async processCasinoRequest(request: CasinoRequest): Promise<CasinoResponse> {
    const response = await this.sendRequest(BetswapCommands.ProcessCasinoRequest, request);
    return (response as { data: CasinoResponse }).data;
  }

  async processBitgoDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessBitgoDeposit, data);
    return (response as { data: T }).data;
  }

  async processBitgoWithdrawal<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessBitgoWithdrawal, data);
    return (response as { data: T }).data;
  }

  async getUser<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.GetUser, data);
    return (response as { data: T }).data;
  }

  async getUserWallets<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.GetUserWallets, data);
    return (response as { data: T }).data;
  }

  async updateTransaction<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.UpdateBitbloxTransaction, data);
    return (response as { data: T }).data;
  }
}
