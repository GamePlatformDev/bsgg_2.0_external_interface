import { createPublicKey } from 'node:crypto';

import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { readFile } from 'fs/promises';
import jwt from 'jsonwebtoken';
import path from 'path';

import {
  GR8GetTransactionParams,
  GR8PerformTransactionBody,
  GR8PerformTransactionParams,
  GR8TokenPayload,
} from './gr8.types';

export class GR8Component {
  private readonly betswap: BetswapComponent;
  config: unknown;
  private _privateKey: string;
  private _publicKey: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config: unknown) {
    this.config = config;
    this.betswap = betswap;

    rpc.registerHandler(RpcCommand.GetGR8Token, async (data: unknown) => {
      const token = this.getToken(data as GR8TokenPayload);
      console.log('token: ', token);
      return { gr8Token: token };
    });
  }
  async init() {
    const privatePath = path.resolve('./keys/gr8.pem');
    this._privateKey = await readFile(privatePath, 'utf-8');
    // const key = createPrivateKey(this.privateKey);
    const publicKey = createPublicKey({ key: this._privateKey, encoding: 'utf-8' });
    this._publicKey = <string>publicKey.export({ type: 'spki', format: 'pem' });
  }

  get publicKey() {
    return this._publicKey;
  }

  async authorizeRequest(ip: string): Promise<boolean> {
    return true;
  }

  getToken(payload: GR8TokenPayload) {
    console.log('get token: ', payload);
    const { userId, currencyCode: defaultCurrency } = payload;
    console.log('userId: ', userId, 'defaultCurrency: ', defaultCurrency);
    const externalUserId = `base-${defaultCurrency}-${userId}`;
    return jwt.sign({ externalUserId, defaultCurrency }, this._privateKey, {
      algorithm: 'RS256',
      expiresIn: '1d',
    });
  }

  async getPlayerBalance(payload: { playerId: string }) {
    const { userId, currencyCode: gr8currency } = GR8Component.parsePlayerId(payload.playerId);
    console.log('userId: ', userId);
    const currencyCode = GR8Component.CurrencyMap[gr8currency] ?? gr8currency;

    return {
      sport: {
        sportsbook: {
          [currencyCode]: {
            cash: Math.floor(100 * Math.random()),
            bonus: 0,
            locked: 0,
            pending: 0,
          },
        },
      },
    };
    // TODO: remove mock
    // const { sportbookBonusBalanceUsd } = await this.betswap.getUserWallet({ userId, currencyCode });
  }
  async performTransaction(params: GR8PerformTransactionParams, body: GR8PerformTransactionBody) {
    console.log('perform transaction: ', params);

    const { userId, currencyCode: gr8currency } = GR8Component.parsePlayerId(params.playerId);
    console.log('userId: ', userId);
    console.log('body: ', body);
    const currencyCode = GR8Component.CurrencyMap[gr8currency] ?? gr8currency;

    return {
      currency: currencyCode,
      platform: body.platform,
      id: body.id,
      type: body.type,
      initiatedAt: body.initiatedAt,
      createdAt: body.createdAt,
      context: body.context,
      amountBreakdown: body.amountBreakdown,
      balances: {
        [currencyCode]: {
          cash: 100,
          bonus: 0,
          locked: 0,
        },
      },
    };
    // TODO: remove mock
    // this.betswap.sendRequest<unknown>(BetswapCommands.CreateGR8Transaction);
  }
  async getTransaction(params: GR8GetTransactionParams) {
    console.log('get transaction: ', params);

    const { userId, currencyCode: gr8currency } = GR8Component.parsePlayerId(params.playerId);
    console.log('userId: ', userId);
    const currencyCode = GR8Component.CurrencyMap[gr8currency] ?? gr8currency;

    return {
      currency: currencyCode,
      platform: 'sport',
      id: params.transactionId,
      type: 'award',
      initiatedAt: '2021-01-20T00:00:00Z',
      createdAt: '2021-01-20T00:00:00Z',
      context: {
        product: 'sportsbook',
        reason: 'bet',
      },
      correlationId: '123421',
      amountBreakdown: {
        bonus: 40,
        cash: 0,
        locked: 10,
      },
      balances: {
        USD: {
          cash: 100,
          bonus: 1,
          locked: 2.01,
        },
      },
      status: 'success',
      error: null,
      alreadyProcessed: null,
    };
    // TODO: remove mock
    // this.betswap.sendRequest<unknown>(BetswapCommands.GetGR8Transaction);
  }

  static parsePlayerId(playerId: string) {
    const [, currencyCode, userId] = playerId.split('-');
    return { currencyCode, userId };
  }

  static CurrencyMap: { [key: string]: string | undefined } = {};
}
