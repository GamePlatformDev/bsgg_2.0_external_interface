import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import jwt from 'jsonwebtoken';

import { BetswapComponent } from '../betswap';
import { RpcCommand, RpcComponent } from '../common/rpc';
import { BitbloxInterface } from './bitblox.interface';
import {
  BitbloxCreateTokenInput,
  BitbloxUpdateTransactionInput,
  BitbloxUpdateTransactionResponse,
} from './bitblox.types';

export class BitbloxComponent implements BitbloxInterface {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  protected readonly secret: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.secret = config.get('bitblox.secret');
    this.logger = new Logger('Bitblox');
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.CreateBitbloxToken, (data) =>
      this.createBitbloxToken(data as BitbloxCreateTokenInput),
    );
  }

  async createBitbloxToken(data: BitbloxCreateTokenInput): Promise<string> {
    const accessToken = jwt.sign(data, this.secret);
    return accessToken as string;
  }

  async user(data: string): Promise<unknown> {
    const jwtData = jwt.verify(data, this.secret);
    if (!jwtData) {
      this.logger.error('Could not verify user', data);
      throw new Error('Could not verify user');
    }
    const userData = this.betswap.getBitbloxUser(jwtData);
    return userData as unknown;
  }

  async updateTransaction(
    data: BitbloxUpdateTransactionInput,
  ): Promise<BitbloxUpdateTransactionResponse> {
    const userData = this.betswap.updateTransaction(data);
    if (!userData) {
      this.logger.error('Could not verify transaction', data.type);
      throw new Error('Could not verify transaction');
    }
    return userData as unknown as BitbloxUpdateTransactionResponse;
  }
}
