import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { IncomingRpcMessage } from '@bsgg/components/common/rabbitmq/rabbitmq.types';
import {
  SoftswissFreespinsRequest,
  SoftswissFreespinsResponse,
} from '@bsgg/components/softswiss/softswiss.types';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { BETSWAP_REQUEST, BETSWAP_RESPONSE } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { BetswapComponentInterface } from './betswap.component.interface';
import {
  BetswapUser,
  BetswapUserInput,
  BetswapUserWallet,
  BetswapWalletInput,
  CasinoRequest,
  CasinoResponse,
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

  async sendRequest<T>(cmd: BetswapCommands, data: unknown): Promise<T> {
    const response = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      { cmd, data },
      BETSWAP_RESPONSE.queue,
    );
    return (response as { data: T }).data;
  }

  async processCasinoRequest(request: CasinoRequest): Promise<CasinoResponse> {
    return this.sendRequest<CasinoResponse>(BetswapCommands.ProcessCasinoRequest, request);
  }

  async processPlayerInfoRequest(request: any): Promise<any> {
    return this.sendRequest<any>(BetswapCommands.ProcessPlayerInfoRequest, request);
  }

  async processInjuryRequest(request: any): Promise<any> {
    return this.sendRequest<any>(BetswapCommands.ProcessInjuryRequest, request);
  }

  async processCasinoFreespinsRequest(
    request: SoftswissFreespinsRequest,
  ): Promise<SoftswissFreespinsResponse> {
    return this.sendRequest<SoftswissFreespinsResponse>(
      BetswapCommands.ProcessCasinoFreespinsRequest,
      request,
    );
  }

  async processBitgoDeposit<T>(data: unknown): Promise<T> {
    return this.sendRequest<T>(BetswapCommands.ProcessBitgoDeposit, data);
  }

  async processBitgoWithdrawal<T>(data: unknown): Promise<T> {
    return this.sendRequest<T>(BetswapCommands.ProcessBitgoWithdrawal, data);
  }

  async getUser(data: BetswapUserInput): Promise<BetswapUser> {
    return this.sendRequest<BetswapUser>(BetswapCommands.GetUser, data);
  }

  async getUserWallet(data: BetswapWalletInput): Promise<BetswapUserWallet> {
    return this.sendRequest<BetswapUserWallet>(BetswapCommands.GetUserWallet, data);
  }

  async updateTransaction<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.CreateBitbloxTransaction, data);
    return response as T;
  }

  async processPayazaDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessPayazaDeposit, data);
    return (response as { data: T }).data;
  }

  async processPayazaWithdrawal<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessPayazaWithdrawal, data);
    return (response as { data: T }).data;
  }

  async processPaycosDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessPaycosDeposit, data);
    return (response as { data: T }).data;
  }

  async processPaycosWithdrawal<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessPaycosWithdrawal, data);
    return (response as { data: T }).data;
  }

  async processBetaPayDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessBetapayDeposit, data);
    return (response as { data: T }).data;
  }

  async processInterkassaDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessInterkassaDeposit, data);
    return (response as { data: T }).data;
  }

  async processInterkassaWithdrawal<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessInterkassaWithdrawal, data);
    return (response as { data: T }).data;
  }

  async processMid88Deposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessMid88Deposit, data);
    return (response as { data: T }).data;
  }

  async processMid88Withdrawal<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessMid88Withdrawal, data);
    return (response as { data: T }).data;
  }

  async processVpayDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessVpayDeposit, data);
    return (response as { data: T }).data;
  }

  async processVpayWithdrawal<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessVpayWithdrawal, data);
    return (response as { data: T }).data;
  }

  async processMandatoDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessMandatoDeposit, data);
    return (response as { data: T }).data;
  }

  async processContiantDeposit<T>(data: unknown): Promise<T> {
    const response = await this.sendRequest(BetswapCommands.ProcessContiantDeposit, data);
    return (response as { data: T }).data;
  }
}
