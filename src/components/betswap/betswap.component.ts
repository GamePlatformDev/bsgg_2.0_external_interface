import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import { IncomingRpcMessage } from '@bsgg/components/rabbitmq/rabbitmq.types';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { BETSWAP_REQUEST, BETSWAP_RESPONSE } from '@bsgg/constants/rabbitMq';
import { VykingActionTypes, VykingTransactionTypes } from '@bsgg/constants/vyking';
import { Logger } from '@bsgg/lib/logger';
import { divide, times } from 'number-precision';

import { BetswapComponentInterface } from './betswap.component.interface';
import {
  CreditUserInput,
  CreditUserResponse,
  CreditUserRpcResponse,
  DebitUserInput,
  DebitUserResponse,
  DebitUserRpcResponse,
  GetUserBalanceInput,
  GetUserBalanceResponse,
  GetUserBalanceRpcResponse,
  RollbackInput,
  RollbackResponse,
  RollbackRpcResponse,
  TransferInput,
  TransferResponse,
  TransferRpcResponse,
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
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.GetUserBalance,
        data: {
          id: input.id,
          vykingId: input.userId.toString(),
        },
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: GetUserBalanceRpcResponse };
    return {
      id: input.id,
      balance: parseInt(String(times(data.balance, 100))),
      timestamp: data.timestamp,
      userId: data.vykingId,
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
          amount: divide(input.amount, 100),
          transferId: input.transferId,
          description: input.description,
          vykingId: input.userId.toString(),
          purpose: VykingTransactionTypes[input.type],
        },
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: DebitUserRpcResponse };
    return {
      id: input.id,
      balance: parseInt(String(times(data.balance, 100))),
      userId: data.vykingId,
      transferId: data.transferId,
      transactionId: data.transactionId,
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
          amount: divide(input.amount, 100),
          transferId: input.transferId,
          description: input.description,
          vykingId: input.userId.toString(),
          purpose: VykingTransactionTypes[input.type],
        },
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: CreditUserRpcResponse };
    return {
      id: input.id,
      userId: data.vykingId,
      balance: parseInt(String(times(data.balance, 100))),
      transferId: data.transferId,
      transactionId: data.transactionId,
    };
  }

  async transfer(input: TransferInput): Promise<TransferResponse> {
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.Transfer,
        data: {
          id: input.id,
          vykingId: input.userId.toString(),
          transfers: input.transfers.map((transaction) => {
            return {
              amount: divide(transaction.amount, 100),
              transferId: transaction.transferId,
              type: VykingActionTypes[transaction.action],
              purpose: VykingTransactionTypes[transaction.type],
              originalTransferId: transaction.originalTransferId ?? null,
            };
          }),
        },
      },
      BETSWAP_RESPONSE.queue,
    );
    const { data } = payload as { data: TransferRpcResponse };
    return {
      id: input.id,
      balance: parseInt(String(times(data.balance, 100))),
      userId: data.vykingId,
      transfers: data.transfers,
    };
  }

  async rollback(input: RollbackInput): Promise<RollbackResponse> {
    const payload = await this.rabbitmq.rpc(
      BETSWAP_REQUEST,
      {
        cmd: BetswapCommands.Rollback,
        data: {
          id: input.id,
          type:
            VykingTransactionTypes[input.type] === VykingTransactionTypes.casinoWinRollback
              ? VykingActionTypes.debit
              : VykingActionTypes.credit,
          transferId: input.transferId,
          originalTransferId: input.originalTransferId,
          vykingId: input.userId.toString(),
          purpose: VykingTransactionTypes[input.type],
        },
      },
      BETSWAP_RESPONSE.queue,
    );

    const { data } = payload as { data: RollbackRpcResponse };
    return {
      id: input.id,
      userId: data.vykingId,
      transferId: data.transferId,
      transactionId: data.transactionId,
      balance: parseInt(String(times(data.balance, 100))),
    } as RollbackResponse;
  }
}
