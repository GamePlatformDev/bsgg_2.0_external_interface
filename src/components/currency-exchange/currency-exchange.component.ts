import {
  IncomingMessage,
  IncomingRpcMessage,
  RabbitmqComponent,
  RpcMessagePayload,
} from '@bsgg/components/common/rabbitmq';
import { RedisComponent } from '@bsgg/components/common/redis';
import { CurrencyExchangeInterface } from '@bsgg/components/currency-exchange/currency-exchange.interface';
import {
  ExchangeRates,
  TradeRecord,
  TradeRecordREST,
} from '@bsgg/components/currency-exchange/currency-exchange.types';
import config from '@bsgg/config';
import Cache from '@bsgg/lib/cache';
import { Logger } from '@bsgg/lib/logger';
import axios from 'axios';
import WebSocket from 'ws';

import {
  CURRENCY_EXCHANGE_REQUEST,
  CurrencyExchangeRpcCommands,
} from './currency-exchange.constants';

export class CurrencyExchangeComponent implements CurrencyExchangeInterface {
  private readonly openExchangeApiUrl: string;
  private readonly openExchangeApiKey: string;
  private readonly coinApiWsUrl: string;
  private readonly coinApiRestUrl: string;
  private readonly coinApiRealtime: boolean;
  private readonly coinApiKey: string;
  private readonly currencyRatesTTL: number;
  private readonly logger: Logger;
  private cache: Cache;
  private ws: WebSocket;

  private readonly rabbitmq: RabbitmqComponent;

  private commandHandlers = {
    [CurrencyExchangeRpcCommands.CurrencyExchangeGetLatestCurrencyRates]:
      this.getLatestCurrencyRates.bind(this),
    [CurrencyExchangeRpcCommands.CurrencyExchangeGetCryptoRates]: this.getCryptoRates.bind(this),
    [CurrencyExchangeRpcCommands.CurrencyExchangeGetRates]: this.getRates.bind(this),
  };

  constructor(rabbitmq: RabbitmqComponent, redis: RedisComponent) {
    this.logger = new Logger('CurrencyExchange');

    this.openExchangeApiUrl = config.get('openExchangeApiUrl');
    this.openExchangeApiKey = config.get('openExchangeRatesApiKey');
    this.coinApiWsUrl = config.get('coinApiWsUrl');
    this.coinApiRestUrl = config.get('coinApiRestUrl');
    this.coinApiRealtime = config.get('coinApiRealtime');
    this.coinApiKey = config.get('coinAPI');
    this.currencyRatesTTL = config.get('currencyRatesTTL');

    this.rabbitmq = rabbitmq;
    this.cache = new Cache(redis.client);

    this.ws = new WebSocket(this.coinApiWsUrl, {
      headers: {
        'X-CoinAPI-Key': this.coinApiKey,
      },
    });
  }

  async init() {
    await this.rabbitmq.setup(CURRENCY_EXCHANGE_REQUEST);
    await this.rabbitmq.consume(CURRENCY_EXCHANGE_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;

      if (!replyTo) {
        this.logger.warn(this.logMessage(cmd, id, 'with no replyTo skipped'));
        return;
      }

      this.logger.info(this.logMessage(cmd, id, 'Incoming rpc call'));

      let data: unknown;
      try {
        data = await this.handleMessage(payload);
        this.logger.debug(this.logMessage(cmd, id, 'handled'));
      } catch (error) {
        this.logger.info(`Message handle error: ${(error as Error).message}`);
        data = { error: (error as Error).message };
      }

      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(this.logMessage(cmd, id, `published to ${replyTo}`));
    });

    this.logger.info('RPC server is up and running');

    if (this.coinApiRealtime) await this.connectCryptoRatesWebSocket();
  }

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(...Object.values(payload.data));
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }

  /**
   * The function "getCurrency" takes a symbol ID as input and returns an array containing the last two elements of the
   * symbol ID after splitting it by underscores.
   * @param {string} symbolId - The `symbolId` parameter is a string that represents a currency symbol.
   * @returns an array of strings, which are the last two elements of the `parts` array.
   */
  public getCurrency(symbolId: string): string[] {
    const parts = symbolId.split('_');
    if (parts.length < 3) {
      throw new Error('Invalid symbol_id format');
    }
    return parts.slice(-2); // Returns the last two elements of the array
  }

  /**
   * The function connects to a WebSocket and subscribes to trade data for cryptocurrency rates, storing the data in a
   * cache.
   */
  async connectCryptoRatesWebSocket() {
    this.ws.on('open', () => {
      this.logger.info('WebSocket connection established');
      this.ws.send(
        JSON.stringify({
          type: 'hello',
          subscribe_data_type: ['trade'],
          subscribe_filter_symbol_id: ['BINANCE_'],
        }),
      );
    });

    this.ws.on('message', async (data) => {
      try {
        const parsedData = JSON.parse(data.toString()) as TradeRecord;
        const currency = this.getCurrency(parsedData.symbol_id);

        if (currency && currency['1'] === 'USDT') {
          await this.cache.set(
            `crypto_rates_${currency['0']}_${currency['1']}`,
            parsedData,
            this.currencyRatesTTL,
          );
        }
      } catch (error) {
        this.logger.error(`Error processing WebSocket message: ${(error as Error).message}`);
      }
    });

    this.ws.on('error', (error) => {
      this.logger.error(`WebSocket error: ${error.message}`);
    });

    this.ws.on('close', () => {
      this.logger.info('WebSocket connection closed');
    });
  }

  /**
   * The function `getLatestCurrencyRates` retrieves the latest exchange rates for a given currency, with the option to use
   * a cached version if available.
   * @param {string} [currency=USD] - The `currency` parameter is a string that represents the base currency for which you
   * want to fetch the latest exchange rates. By default, it is set to 'USD', which means the exchange rates will be
   * fetched for the US Dollar as the base currency. However, you can pass any valid currency code
   * @returns The function `getLatestCurrencyRates` returns a Promise that resolves to an object of type `ExchangeRates`.
   */
  public async getLatestCurrencyRates(currency: string = 'USD'): Promise<ExchangeRates> {
    const cacheKey = `rates_${currency}`;
    const cachedRates = await this.cache.get(cacheKey);

    if (cachedRates) {
      this.logger.info('Returning cached rates');
      return cachedRates as ExchangeRates;
    }

    try {
      const response = await axios.get(`${this.openExchangeApiUrl}latest.json`, {
        params: {
          app_id: this.openExchangeApiKey,
          base: currency,
        },
      });
      this.cache.set(cacheKey, response.data, this.currencyRatesTTL);
      return response.data;
    } catch (error) {
      this.logger.error((error as Error).message);
      throw new Error('Error fetching exchange rates');
    }
  }

  /**
   * The `getCryptoRates` function retrieves cryptocurrency rates from an API, caches the response, and returns the rates.
   * @param [currency=BTC] - The `currency` parameter represents the cryptocurrency for which you want to get the rates. It
   * is a string value, and the default value is 'BTC' (Bitcoin).
   * @param [currencyRatio=USDT] - The `currencyRatio` parameter represents the ratio of the currency to which you want to
   * convert the cryptocurrency. In the given code, it is set to `'USDT'`, which means the cryptocurrency rates will be
   * fetched in relation to the USDT (Tether) currency.
   * @returns The function `getCryptoRates` returns a Promise that resolves to a `TradeRecord` object.
   */
  async getCryptoRates(currency = 'BTC', currencyRatio = 'USD'): Promise<TradeRecordREST> {
    const cacheKey = `crypto_rates_${currency}_${currencyRatio}`;
    const cachedRates = await this.cache.get(cacheKey);

    if (cachedRates) {
      this.logger.info('Returning cached crypto rates');
      return cachedRates as TradeRecordREST;
    }

    try {
      const response = await axios.get(
        `${this.coinApiRestUrl}exchangerate/${currency}/${currencyRatio}`,
        {
          maxBodyLength: Infinity,
          headers: {
            Accept: 'application/json',
            'X-CoinAPI-Key': this.coinApiKey,
          },
        },
      );
      this.cache.set(cacheKey, response.data, this.currencyRatesTTL);
      return response.data;
    } catch (error) {
      this.logger.error(`Error fetching crypto rates: ${(error as Error).message}`);
      throw new Error('Error fetching cryptocurrency rates');
    }
  }

  /**
   * The function `getRates` retrieves exchange rates for either currency or cryptocurrency based on the specified type.
   * @param {"currency" | "crypto"} type - The `type` parameter is a string that can have two possible values: 'currency'
   * or 'crypto'. It determines the type of rates to retrieve.
   * @param [currency=USD] - The `currency` parameter is a string that represents the base currency for which you want to
   * get the exchange rates. It defaults to 'USD' if not provided.
   * @param [currencyRatio=USDT] - The `currencyRatio` parameter is used to specify the ratio of the currency to be used in
   * the crypto rates. It is optional and defaults to 'USDT' if not provided.
   * @param realtime
   * @returns The function `getRates` returns a `Promise` that resolves to either an `ExchangeRates` object or a
   * `TradeRecord` object.
   */
  async getRates(
    type: 'currency' | 'crypto',
    currency = 'BTC',
    currencyRatio = 'USD',
    realtime = false, // cryptocurrencies only
  ): Promise<unknown> {
    if (realtime) currencyRatio = 'USDT';

    if (type !== 'currency' && type !== 'crypto') {
      throw new Error('Invalid rate type');
    }

    const cacheKey =
      type === 'currency' ? `rates_${currency}` : `crypto_rates_${currency}_${currencyRatio}`;

    try {
      // Check if data is available in cache
      const cachedData = await this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData;
      }

      // Fetch data using existing methods if not in cache
      if (type === 'currency') {
        return await this.getLatestCurrencyRates(currency);
      } else if (type === 'crypto') {
        return await this.getCryptoRates(currency, currencyRatio);
      }
    } catch (error) {
      this.logger.error(`Error in getRates with type ${type}: ${(error as Error).message}`);
      throw error;
    }
  }
}
