import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import jwt from 'jsonwebtoken';
import { plus, times } from 'number-precision';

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

    const userData = await this.betswap.getUser({ id: jwtData.userId });
    const userWallet = await this.betswap.getUserWallet({
      userId: jwtData.userId,
      currencyCode: jwtData.currencyCode,
    });

    if (!userData) {
      this.logger.error('Could not find user', data);
      throw new Error('Could not find user');
    }

    console.log('userWallet: ', userWallet);

    const main = Math.floor(times(Math.max(userWallet.availableBalanceUsd, 0), 1, 10 ** 1));
    const bonus = Math.floor(times(Math.max(userWallet.casinoBonusBalanceUsd, 0), 1, 10 ** 1));
    const totalBalance = plus(main, bonus);

    return {
      id: userData.id,
      username: userData.userName,
      email: userData.email ?? '',
      // balance: userWallet.availableBalanceUsd,
      balance: totalBalance,
    } as unknown;
  }

  async updateTransaction(
    data: BitbloxUpdateTransactionInput,
    token: string,
  ): Promise<BitbloxUpdateTransactionResponse> {
    const jwtData = jwt.verify(token, this.secret);
    const userData = this.betswap.updateTransaction({
      ...data,
      userCurrency: jwtData.currencyCode,
    });
    return userData as unknown as BitbloxUpdateTransactionResponse;
  }
}
