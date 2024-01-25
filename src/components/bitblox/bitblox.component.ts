import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import jwt from 'jsonwebtoken';

import { BetswapComponent } from '../betswap';
import { RpcCommand, RpcComponent } from '../common/rpc';
import { CurrencyComponent } from '../currency';
import { BitbloxInterface } from './bitblox.interface';
import {
  BitbloxCreateTokenInput,
  BitbloxUpdateTransactionInput,
  BitbloxUpdateTransactionResponse,
  BitbloxUser,
  UserWallets,
} from './bitblox.types';

export class BitbloxComponent implements BitbloxInterface {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private readonly currency: CurrencyComponent;
  protected readonly secret: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent, currency: CurrencyComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.currency = currency;
    this.secret = config.get('bitbloxSecret');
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

  async getUserData(data: string): Promise<unknown> {
    const jwtData = jwt.verify(data, this.secret);

    const userData: BitbloxUser = await this.betswap.getUser({ id: jwtData.userId });
    const userWallets: UserWallets = await this.betswap.getUserWallet({
      userId: jwtData.userId,
      currencyCode: jwtData.currencyCode,
    });

    if (!userData) {
      this.logger.error('Could not find user', data);
      throw new Error('Could not find user');
    }

    return {
      id: userData.id,
      username: userData.userName,
      email: userData.email,
      balance: userWallets.availableBalanceUsd,
    } as unknown;
  }

  async updateTransaction(
    data: BitbloxUpdateTransactionInput,
  ): Promise<BitbloxUpdateTransactionResponse> {
    const userData = this.betswap.updateTransaction(data);
    return userData as unknown as BitbloxUpdateTransactionResponse;
  }
}
