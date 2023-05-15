import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import { IncomingRpcMessage } from '@bsgg/components/rabbitmq/rabbitmq.types';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { BETSWAP_REQUEST, BETSWAP_RESPONSE } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { VykingTransactionTypes } from '@bsgg/constants/vyking';
import { BetswapComponentInterface } from './betswap.component.interface';
import { CreditUserInput, CreditUserResponse, CreditUserRpcResponse, DebitUserInput, DebitUserResponse, DebitUserRpcResponse, GetUserBalanceInput, GetUserBalanceResponse, GetUserBalanceRpcResponse, ProcessTransactionsInput, ProcessTransactionsResponse, ProcessTransactionsRpcResponse } from './betswap.types';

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
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.GetUserBalance,
        data: {
          id: input.id,
          vykingId: input.userId.toString()
        }
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: GetUserBalanceRpcResponse };
    return {
      id: input.id,
      balance: data.balance,
      timestamp: data.timestamp,
      userId: data.vykingId
    };
  }

  async debitUser(input: DebitUserInput): Promise<DebitUserResponse> {
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.UpdateUserBalance,
        data: {
          id: input.id,
          type: 'Debit',
          amount: input.amount,
          transferId: input.transferId,
          description: input.description,
          vykingId: input.userId.toString(),
          purpose: VykingTransactionTypes[input.type]
        }
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: DebitUserRpcResponse };
    return {
      id: input.id,
      balance: data.balance,
      userId: data.vykingId,
      transferId: data.transferId,
      transactionId: data.transactionId
    };
  }

  async creditUser(input: CreditUserInput): Promise<CreditUserResponse> {
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.UpdateUserBalance,
        data: {
          id: input.id,
          type: 'Credit',
          amount: input.amount,
          transferId: input.transferId,
          description: input.description,
          vykingId: input.userId.toString(),
          purpose: VykingTransactionTypes[input.type]
        }
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: CreditUserRpcResponse };
    return {
      id: input.id,
      userId: data.vykingId,
      balance: data.balance,
      transferId: data.transferId,
      transactionId: data.transactionId
    };
  }

  async processTransactions(input: ProcessTransactionsInput): Promise<ProcessTransactionsResponse> {
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.ProcessTransactions,
        data: {
          id: input.id,
          vykingId: input.userId.toString(),
          transactions: input.transactions.map(transaction => {
            const purpose = VykingTransactionTypes[transaction.type]
            const type = purpose === VykingTransactionTypes.casinoBet ? 'Debit' : 'Credit';
            return {
              type,
              purpose,
              amount: transaction.amount,
              transferId: transaction.transferId,
              description: transaction.description
            }
          })
        }
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: ProcessTransactionsRpcResponse };
    return {
      id: input.id,
      balance: data.balance,
      userId: data.vykingId,
      transactions: data.transactions
    };
  }
}
