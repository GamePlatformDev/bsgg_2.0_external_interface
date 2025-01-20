import { createPublicKey } from 'node:crypto';

import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { SchemaRegistry } from '@kafkajs/confluent-schema-registry';
import { readFile } from 'fs/promises';
import jwt from 'jsonwebtoken';
import { CompressionCodecs, CompressionTypes, Kafka } from 'kafkajs';
import LZ4Codec from 'kafkajs-lz4';
import { multiply } from 'lodash';
import path from 'path';

import { GR8ResultsMap } from './gr8.constants';
import {
  GR8Config,
  GR8GetTransactionParams,
  GR8PerformTransactionBody,
  GR8PerformTransactionParams,
  GR8ProcessResult,
  GR8RpcResponse,
  GR8TokenPayload,
  ProcessGR8TxResult,
} from './gr8.types';

CompressionCodecs[CompressionTypes.LZ4] = new LZ4Codec().codec;

export class GR8Component {
  private readonly betswap: BetswapComponent;
  private readonly config: GR8Config;
  private _privateKey: string;
  private _publicKey: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config: GR8Config) {
    this.config = config;
    this.betswap = betswap;

    rpc.registerHandler(RpcCommand.GetGR8Token, async (data: unknown) => {
      const token = this.getToken(data as GR8TokenPayload);
      return { gr8Token: token };
    });

    const kafka = new Kafka({
      clientId: 'cl6',
      // brokers: [this.config.kafkaHost],
      brokers: ['kip.a2x2a.com:11001', 'kip.a2x2a.com:11002', 'kip.a2x2a.com:11003'],
      // authenticationTimeout: 10000,
      // reauthenticationThreshold: 10000,
      ssl: true,
      sasl: {
        mechanism: 'scram-sha-512', // scram-sha-256 or scram-sha-512
        username: this.config.kafkaUsername,
        password: this.config.kafkaPassword,
      },
    });

    const registry = new SchemaRegistry({
      host: this.config.kafkaSRHost,
      auth: {
        username: this.config.kafkaSRUsername,
        password: this.config.kafkaSRPassword,
      },
    });

    // const producer = kafka.producer();
    // const consumer = kafka.consumer({ groupId: this.config.kafkaTopic });
    const consumer = kafka.consumer({ groupId: 'cl6' });

    const run = async () => {
      // Consuming
      await consumer.connect();

      await consumer.subscribe({ topic: this.config.kafkaTopic });

      await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          console.log(topic, partition);
          if (!message) return console.log('no message');
          console.log('message: ', JSON.stringify(message));
          // const messageData = JSON.parse(message.toString());
          if (message?.key && message?.value) {
            console.log('key: ', message.key.toString());
            // const decodedKey = await registry.decode(message?.key);

            const decodedValue = await registry.decode(message?.value);
            console.log('decodedValue: ', JSON.stringify(decodedValue, null, 2));
            // console.log({ decodedKey, decodedValue });
          }
          // console.log('messageData: ', JSON.stringify(message, null, 2));
        },
      });
    };

    run().catch(console.error);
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
            origin: 'Betswap',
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
            origin: 'Betswap',
          },
        } as ProcessGR8TxResult;
      });
  }

  static parsePlayerId(playerId: string) {
    const [, currencyCode, userId] = playerId.split('-');
    return { currencyCode, userId };
  }

  static convertRpcResponse(response: GR8RpcResponse): ProcessGR8TxResult {
    const { responsePayload, result, errorMessage } = response;

    if (!responsePayload || result !== GR8ProcessResult.OK) {
      const { code, message } = GR8ResultsMap[result] ?? GR8ResultsMap[GR8ProcessResult.OtherError];
      return {
        error: {
          code,
          message: errorMessage ?? message ?? 'Unknown Error',
          origin: 'Betswap',
        },
      } as ProcessGR8TxResult;
    }

    return responsePayload;
  }

  static convertRealCurrencyCode(currency) {
    const currencyMap = {
      ETH: 'METH',
      BTC: 'UBTC',
      BSGG: 'USD',
      // TON: 'USD',
      LTC: 'USD',
      BSD: 'USD',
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
      // TON: +usdAmount,
      LTC: +usdAmount,
      BSD: +usdAmount,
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

  static getPlayerId(defaultCurrency, convertedCurrency, userId) {
    console.log('getPlayerId: ', defaultCurrency, convertedCurrency, userId);
    const keepDefaultCurrencyList = {
      BSGG: true,
      LTC: true,
      // TON: true,
      BSD: true,
    };
    const playerIdCurrency =
      (keepDefaultCurrencyList[defaultCurrency] && defaultCurrency) || convertedCurrency;
    console.log('playerIdCurrency: ', playerIdCurrency);
    return `bsgg-${playerIdCurrency}-${userId}`;
  }
}
