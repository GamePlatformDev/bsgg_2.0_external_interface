import { createPublicKey } from 'node:crypto';

import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import { Logger } from '@bsgg/lib/logger';
import { SchemaRegistry } from '@kafkajs/confluent-schema-registry';
import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  CreateAxiosDefaults,
  InternalAxiosRequestConfig,
} from 'axios';
import { readFile } from 'fs/promises';
import jwt from 'jsonwebtoken';
import { CompressionCodecs, CompressionTypes, Consumer, Kafka } from 'kafkajs';
import LZ4Codec from 'kafkajs-lz4';
import { multiply } from 'lodash';
import path from 'path';

import { GR8ResultsMap } from './gr8.constants';
import {
  ExtentedAxiosRequestConfig,
  GR8Config,
  GR8GetTransactionParams,
  Gr8GrantBonusInput,
  GR8PerformTransactionBody,
  GR8PerformTransactionParams,
  GR8ProcessResult,
  GR8RpcResponse,
  GR8TokenPayload,
  Gr8VoidBOnusInput,
  ProcessGR8TxResult,
} from './gr8.types';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

CompressionCodecs[CompressionTypes.LZ4] = new LZ4Codec().codec;

export class GR8Component {
  private readonly logger: Logger;
  private apiClient: AxiosInstance;
  private webhookClient: AxiosInstance;
  private readonly kafka: Kafka;
  private readonly kafkaSchemaRegistry: SchemaRegistry;
  private readonly kafkaConsumer: Consumer;
  private readonly betswap: BetswapComponent;
  private readonly config: GR8Config;
  private _privateKey: string;
  private _publicKey: string;
  private s2sToken: string;
  private s2sTokenExpirationTime: number;
  private maxS2SBetDataAttempts: number;
  private s2sDataRetryInterval: number;

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config: GR8Config) {
    this.config = config;
    this.betswap = betswap;
    this.logger = new Logger('gr8');

    this.webhookClient = axios.create({
      baseURL: `https://webhooks.${this.config.crmGateway}`,
    });

    this.webhookClient.interceptors.response.use((res) => res, getErrorInterceptor(this.logger));

    this.maxS2SBetDataAttempts = 5;
    this.s2sDataRetryInterval = 1000;

    this.apiClient = axios.create(<CreateAxiosDefaults>{
      baseURL: `https://${this.config.s2sHost}`,
      useAuth: true,
    });

    this.apiClient.interceptors.request.use(
      async (requestConfig: ExtentedAxiosRequestConfig): Promise<InternalAxiosRequestConfig> => {
        console.log('interceptor started');
        if (requestConfig.useAuth) {
          const isAuthorised = this.s2sToken && this.s2sTokenExpirationTime > Date.now();
          if (!isAuthorised) {
            console.log('Not authorised!', this.s2sTokenExpirationTime, Date.now());
            await this.refreshS2SToken();
          }
          requestConfig.headers['Content-Type'] = 'application/json';
          requestConfig.headers['Host'] = this.config.s2sHost;
          requestConfig.headers['X-Operator-Id'] = this.config.s2sOperatorId;
          requestConfig.headers['X-Brand'] = this.config.s2sBrand;
          requestConfig.headers['Authorization'] = this.s2sToken;
        }
        return requestConfig;
      },
      null,
      {
        synchronous: false,
      },
    );

    this.kafka = new Kafka({
      clientId: this.config.kafkaClientId,
      brokers: [this.config.kafkaBroker1, this.config.kafkaBroker2, this.config.kafkaBroker3],
      ssl: true,
      sasl: {
        mechanism: 'scram-sha-512',
        username: this.config.kafkaUsername,
        password: this.config.kafkaPassword,
      },
    });
    this.kafkaSchemaRegistry = new SchemaRegistry({
      host: this.config.kafkaSRHost,
      auth: {
        username: this.config.kafkaSRUsername,
        password: this.config.kafkaSRPassword,
      },
    });
    this.kafkaConsumer = this.kafka.consumer({ groupId: this.config.kafkaClientId });

    rpc.registerHandler(RpcCommand.GetGR8Token, async (data: unknown) => {
      const token = this.getToken(data as GR8TokenPayload);
      return { gr8Token: token };
    });

    rpc.registerHandler(RpcCommand.GrantGR8Bonus, async (data: unknown) => {
      await this.grantBonus(data as Gr8GrantBonusInput);
      return { ok: true };
    });

    rpc.registerHandler(RpcCommand.VoidGR8Bonus, async (data: unknown) => {
      await this.voidBonus(data as Gr8VoidBOnusInput);
      return { ok: true };
    });
  }

  async init() {
    const privatePath = path.resolve('./keys/gr8.pem');
    this._privateKey = await readFile(privatePath, 'utf-8');
    const publicKey = createPublicKey({ key: this._privateKey, encoding: 'utf-8' });
    this._publicKey = <string>publicKey.export({ type: 'spki', format: 'pem' });
    await this.refreshS2SToken();
    await this.consumeKafkaMessages().catch(console.error);
  }

  get publicKey() {
    return this._publicKey;
  }

  async authorizeRequest(ip: string): Promise<boolean> {
    return true;
  }

  async consumeKafkaMessages() {
    await this.kafkaConsumer.connect();
    await this.kafkaConsumer.subscribe({ topic: this.config.kafkaTopic });
    await this.kafkaConsumer.run({
      autoCommit: true,
      // autoCommitInterval: 5000,
      eachMessage: async ({ topic, partition, message }) => {
        console.log(topic, partition);
        if (!message) return console.log('no message');
        if (message?.key && message?.value) {
          // const key = message.key.toString();
          const value = await this.kafkaSchemaRegistry.decode(message?.value);
          const { betId } = value;
          const s2sBetData = await this.getS2SBetData(betId);
          await this.betswap
            .sendRequest(BetswapCommands.ProcessGR8KafkaMessage, {
              kafkaBetData: value,
              s2sBetData,
            })
            .catch((err: RpcError) => {
              const errorMessage = err.details?.message ?? err.message;
              this.logger.error(errorMessage);
            });
        } else {
          console.log('FAILED TO PARSE KAFKA KEY/VALUE');
        }
      },
    });
  }

  async getS2SBetData(betId: string, attempt: number = 1) {
    const { data: betData, status } = await this.apiClient.get(`/v1/sport/v1/bets/${betId}`);
    if (status === 200) {
      return betData;
    } else if (attempt <= this.maxS2SBetDataAttempts) {
      await wait(this.s2sDataRetryInterval);
      console.log('RETRY ATTEMPT: ', attempt + 1);
      return this.getS2SBetData(betId, attempt + 1);
    } else {
      return null;
    }
  }

  async refreshS2SToken() {
    try {
      const requestTokenData = {
        client_id: this.config.s2sClientId,
        client_secret: this.config.s2sClientSecret,
        grant_type: this.config.s2sGrantType,
      };
      const config = {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Host: this.config.s2sHost,
        },
        useAuth: false,
      };
      const tokenData = await this.apiClient.post(
        '/v1/oauth/token',
        requestTokenData,
        <AxiosRequestConfig>config,
      );
      const token = tokenData.data.access_token;
      this.s2sToken = token;
      const payload = jwt.decode(token);
      this.s2sTokenExpirationTime = payload.exp * 1000;
    } catch (err) {
      this.logger.warn(`GR8 S2S token error: ${(err as Error).message}`);
      // throw new Error('Error parsing JWT token');
    }
  }

  getToken(payload: GR8TokenPayload) {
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

    try {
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
              ).toString(),
              bonus: '0',
              locked: '0',
              pending: '0',
            },
          },
          main: {
            [gr8ResponseCurrency]: {
              cash: GR8Component.convertRealCurrencyAmount(
                responseCurrencyCode,
                availableBalance,
                availableBalanceUsd,
              ).toString(),
              bonus: '0',
              locked: '0',
              pending: '0',
            },
          },
        },
      };
    } catch (err) {
      this.logger.warn(`GR8 get user balance error: ${(err as Error).message}`);
      return {
        error: {
          code: 'error.user.not-found',
          message: 'User with specified Id was not found',
          origin: 'Betswap',
        },
      };
    }
  }
  async performTransaction(params: GR8PerformTransactionParams, body: GR8PerformTransactionBody) {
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

  async grantBonus(data: Gr8GrantBonusInput): Promise<void> {
    const { webhookId, activationId } = data;
    const currencyCode = GR8Component.convertRealCurrencyCode(data.currencyCode);
    const userId = GR8Component.getPlayerId(data.currencyCode, currencyCode, data.userId);
    const amount = GR8Component.convertRealCurrencyAmount(
      data.currencyCode,
      data.amount,
      data.amount,
    );
    const response = await this.webhookClient.put(`/${webhookId}`, {
      userId,
      activationId,
      properties: { currencyCode, amount },
    });
    console.log('GR8 Grant Bonus Data: ', response.data);
  }

  async voidBonus(data: Gr8VoidBOnusInput): Promise<void> {
    const { webhookId, activationId } = data;
    const response = await this.webhookClient.delete(`/${webhookId}`, { params: { activationId } });
    console.log('GR8 Void Bonus Data: ', response.data);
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
    const keepDefaultCurrencyList = {
      BSGG: true,
      LTC: true,
      // TON: true,
      BSD: true,
    };
    const playerIdCurrency =
      (keepDefaultCurrencyList[defaultCurrency] && defaultCurrency) || convertedCurrency;
    return `bsgg-${playerIdCurrency}-${userId}`;
  }
}
