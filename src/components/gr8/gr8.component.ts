import { createPublicKey } from 'node:crypto';

import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { GR8ResultsMap } from '@bsgg/components/gr8/gr8.constants';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { readFile } from 'fs/promises';
import jwt from 'jsonwebtoken';
import { multiply } from 'lodash';
import path from 'path';

import {
  GR8GetTransactionParams,
  GR8PerformTransactionBody,
  GR8PerformTransactionParams,
  GR8ProcessResult,
  GR8RpcResponse,
  GR8TokenPayload,
  ProcessGR8TxResult,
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
    const convertedCurrency = GR8Component.convertRealCurrencyCode(defaultCurrency);

    const externalUserId = GR8Component.getPlayerId(defaultCurrency, convertedCurrency, userId);
    // const externalUserId = `bsgg-${convertedCurrency}-${userId}`;
    return jwt.sign({ externalUserId, defaultCurrency: convertedCurrency }, this._privateKey, {
      algorithm: 'RS256',
      expiresIn: '1d',
    });
  }

  async getPlayerBalance(payload: { playerId: string }) {
    const { currencyCode: gr8currency, userId } = GR8Component.parsePlayerId(payload.playerId);
    const currencyCode = GR8Component.convertVirtualCurrencyCode(gr8currency);

    const {
      currencyCode: responseCurrencyCode,
      availableBalance,
      availableBalanceUsd,
    } = await this.betswap.getUserWallet({
      userId,
      currencyCode,
    });

    const gr8ResponseCurrency = GR8Component.convertRealCurrencyCode(responseCurrencyCode);

    return {
      sport: {
        sportsbook: {
          [gr8ResponseCurrency]: {
            cash: GR8Component.convertRealCurrencyAmount(
              responseCurrencyCode,
              availableBalance,
              availableBalanceUsd,
            ),
            bonus: 0,
            locked: 0,
            pending: 0,
          },
        },
      },
    };
  }
  async performTransaction(params: GR8PerformTransactionParams, body: GR8PerformTransactionBody) {
    console.log('perform transaction: ', params);

    // const { userId, currencyCode: gr8currency } = GR8Component.parsePlayerId(params.playerId);
    const { userId, currencyCode } = GR8Component.parsePlayerId(params.playerId);
    console.log('userId: ', userId);
    console.log('body: ', body);
    // const currencyCode = GR8Component.convertVirtualCurrencyCode(gr8currency);

    // const transactionData = GR8Component.convertBodyCurrencyAmount(body);

    const reqData = { userId, currencyCode, transactionData: body };
    return await this.betswap
      .sendRequest<GR8RpcResponse>(BetswapCommands.ProcessGR8Transaction, reqData)
      .then((resData) => {
        return GR8Component.convertRpcResponse(resData);
      })
      .catch((err: RpcError) => {
        const errorMessage = err.details?.message ?? err.message;
        return {
          error: {
            code: 'RPC.error',
            message: errorMessage ?? 'Unknown Error',
            origin: 'xWallet',
          },
        } as ProcessGR8TxResult;
      });
  }
  async getTransaction(params: GR8GetTransactionParams) {
    const { playerId, transactionId } = params;
    const { userId } = GR8Component.parsePlayerId(playerId);
    const reqData = { userId, transactionId };
    return await this.betswap
      .sendRequest<GR8RpcResponse>(BetswapCommands.GetGR8Transaction, reqData)
      .then((resData) => {
        return GR8Component.convertRpcResponse(resData);
      })
      .catch((err: RpcError) => {
        const errorMessage = err.details?.message ?? err.message;
        return {
          error: {
            code: 'RPC.error',
            message: errorMessage ?? 'Unknown Error',
            origin: 'xWallet',
          },
        } as ProcessGR8TxResult;
      });
  }

  static parsePlayerId(playerId: string) {
    const [, currencyCode, userId] = playerId.split('-');
    return { currencyCode, userId };
  }

  static CurrencyMap: { [key: string]: string | undefined } = {};

  static convertRpcResponse(response: GR8RpcResponse): ProcessGR8TxResult {
    const { responsePayload, result, errorMessage } = response;

    if (!responsePayload || result !== GR8ProcessResult.OK) {
      const { code, message } = GR8ResultsMap[result] ?? GR8ResultsMap[GR8ProcessResult.OtherError];
      return {
        error: {
          code,
          message: errorMessage ?? message ?? 'Unknown Error',
          origin: 'xWallet',
        },
      } as ProcessGR8TxResult;
    }

    // const {
    //   balance,
    //   betId,
    //   currencyCode,
    //   amount,
    //   reason,
    //   transactionId,
    //   transactionType,
    //   createdAt,
    //   initiatedAt,
    // } = responsePayload;
    //
    // return {
    //   currency: GR8Component.convertRealCurrencyCode(currencyCode),
    //   platform: 'sport',
    //   id: transactionId,
    //   type: transactionType,
    //   initiatedAt: (initiatedAt && new Date(initiatedAt).toUTCString()) || body?.initiatedAt,
    //   createdAt: (createdAt && new Date(createdAt).toUTCString()) || body?.createdAt,
    //   context: {
    //     product: 'sportsbook',
    //     reason: reason,
    //     betId: betId,
    //   },
    //   amountBreakdown: {
    //     bonus: 0,
    //     cash: +GR8Component.convertRealCurrencyAmount(currencyCode, amount),
    //     locked: 0,
    //   },
    //   balances: {
    //     [GR8Component.convertRealCurrencyCode(currencyCode)]: {
    //       cash: +GR8Component.convertRealCurrencyAmount(currencyCode, balance),
    //       bonus: 0,
    //       locked: 0,
    //     },
    //   },
    //   status: 'success',
    //   error: null,
    //   alreadyProcessed: null,
    // };
    return responsePayload;
  }
  // static convertBodyCurrencyAmount(body) {
  //   const { amountBreakdown, currency } = body;
  //   const realCurrency = this.convertVirtualCurrencyCode(currency);
  //   body.currency = realCurrency;
  //   if (+amountBreakdown?.cash > 0) {
  //     const convertedAmount = this.convertVirtualCurrencyAmount(realCurrency, amountBreakdown.cash);
  //     console.log('converted amount: ', convertedAmount);
  //     body.amountBreakdown.cash = convertedAmount;
  //   }
  //   return body;
  // }

  static convertRealCurrencyCode(currency) {
    const currencyMap = {
      ETH: 'METH',
      BTC: 'UBTC',
      BSGG: 'USD',
      TON: 'USD',
      LTC: 'USD',
    };
    return currencyMap[currency] || currency;
  }

  static convertRealCurrencyAmount(currency, amount, usdAmount) {
    console.log('convertRealCurrencyAmount: ', currency, amount);
    const currencyMultiplier = {
      ETH: 1000,
      BTC: 1000000,
    };
    const usdAmountMap = {
      BSGG: +usdAmount,
      TON: +usdAmount,
      LTC: +usdAmount,
    };
    return multiply(usdAmountMap[currency] || +amount, currencyMultiplier[currency] || 1).toFixed(
      2,
    );
  }

  static convertVirtualCurrencyCode(currency) {
    const currencyMap = {
      METH: 'ETH',
      UBTC: 'BTC',
    };
    return currencyMap[currency] || currency;
  }

  // static convertVirtualCurrencyAmount(currency, amount) {
  //   console.log('convertVirtualCurrencyAmount: ', currency, amount);
  //   const currencyMultiplier = {
  //     ETH: 0.001,
  //     BTC: 0.000001,
  //   };
  //   return multiply(+amount, currencyMultiplier[currency] || 1);
  // }

  static getPlayerId(defaultCurrency, convertedCurrency, userId) {
    console.log('getPlayerId: ', defaultCurrency, convertedCurrency, userId);
    const keepDefaultCurrencyList = {
      BSGG: true,
      LTC: true,
      TON: true,
    };
    const playerIdCurrency =
      (keepDefaultCurrencyList[defaultCurrency] && defaultCurrency) || convertedCurrency;
    console.log('playerIdCurrency: ', playerIdCurrency);
    return `bsgg-${playerIdCurrency}-${userId}`;
  }
}
