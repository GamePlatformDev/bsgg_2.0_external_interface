import { FeedComponent, FeedEvent } from '@bsgg/components/common/feed';
import { RedisComponent } from '@bsgg/components/common/redis';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { CurrencyExceptions } from '@bsgg/components/currency/currency.constants';
import Cache from '@bsgg/lib/cache';
import { mapLimit } from 'async';
import dayjs from 'dayjs';
import { groupBy, keyBy } from 'lodash';

import { CoinApiComponent } from './coinApi';
import { Currency, CurrencyConfig, CurrencyRate, GetRatesOptions } from './currency.types';
import { OpenExchangeComponent } from './openExchange';

export class CurrencyComponent {
  private readonly feed: FeedComponent;
  private readonly openExchange: OpenExchangeComponent;
  private readonly coinApi: CoinApiComponent;
  private readonly cache: Cache;

  constructor(
    rpc: RpcComponent,
    feed: FeedComponent,
    redis: RedisComponent,
    config: CurrencyConfig,
  ) {
    this.feed = feed;
    this.openExchange = new OpenExchangeComponent(config.openExchange);
    this.coinApi = new CoinApiComponent(config.coinApi);
    this.cache = new Cache(redis.client, { ttl: 24 * 3600 });

    this.coinApi.rateHandler = this.handleCurrencyRateChanged.bind(this);

    rpc.registerHandler(RpcCommand.GetCurrencyRates, async (data: unknown) => {
      const { currencies, maxAge } = data as { currencies: Currency[]; maxAge?: number };
      const currencyRates = await this.getRates(currencies, { maxAge });
      return { currencyRates };
    });

    rpc.registerHandler(RpcCommand.GetCurrencyRate, async (data) => {
      const { currency } = data as { currency: Currency; maxAge?: number };
      const currencyRate = await this.getRate(currency);
      return { currencyRate };
    });
  }

  async init() {
    // TODO Check coinApi realtime. ws free scope is trade only, not exrate
    // await this.coinApi.init();
    // const realtimeCurrencies = await this.getRealtimeCurrencies();
    // if (realtimeCurrencies) {
    //   await this.coinApi.subscribe(realtimeCurrencies);
    // }
  }

  /**
   * The function `getRates` retrieves currency exchange rates, caching and persisting them while handling API calls for
   * uncached currencies.
   * @param {Currency[]} currencies - The `currencies` parameter in the `getRates` function is an array of Currency
   * objects. Each Currency object likely has properties such as `code` (currency code like USD, EUR), `isCrypto` (boolean
   * indicating if it's a cryptocurrency), and possibly other relevant information about the currency
   * @param {GetRatesOptions} [options] - The `options` parameter in the `getRates` function is an optional object that can
   * contain configuration options for fetching currency rates. In this function, the `maxAge` option is used to specify
   * the maximum age of cached rates that should be considered valid. If the cached rates are older than the
   * @returns The `getRates` function returns a Promise that resolves to an array of `CurrencyRate` objects. These objects
   * represent the exchange rates for the specified currencies. The function first retrieves cached rates based on the
   * provided currencies and options, then fetches fresh rates for any uncached currencies using external APIs (coinApi and
   * openExchange). Finally, it persists the fresh rates and returns a combined array of cached
   */
  async getRates(currencies: Currency[], options?: GetRatesOptions): Promise<CurrencyRate[]> {
    const { maxAge = null } = options ?? {};
    const timestamp = maxAge ? dayjs().subtract(maxAge, 's').unix() : null;
    const cached = await this.retrieveCachedRates(currencies, timestamp);
    const cacheMap = keyBy(cached, 'code');
    const uncached = currencies.filter((currency) => !cacheMap[currency.code]);
    const groups = groupBy(
      uncached,
      ({ isCrypto, code }) => CurrencyExceptions[code] ?? (isCrypto ? 'coinApi' : 'openExchange'),
    );

    const ratePromises = [
      groups.coinApi ? this.coinApi.getRates(groups.coinApi) : Promise.resolve([]),
      groups.openExchange ? this.openExchange.getRates(groups.openExchange) : Promise.resolve([]),
    ];

    const results = await Promise.allSettled(ratePromises);
    const freshEntries = results.reduce<CurrencyRate[]>((acc, result) => {
      if (result.status === 'fulfilled') {
        return acc.concat(result.value);
      }
      // Log rejected promise error
      console.error('API call failed:', result.reason);
      return acc;
    }, []);

    await this.persistRates(freshEntries);
    return cached.concat(freshEntries);
  }

  async getRate(currency: Currency): Promise<CurrencyRate> {
    const [currencyRate] = await this.getRates([currency]);
    return currencyRate;
  }

  async retrieveCachedRates(
    currencies: Currency[],
    timestamp: number | null = null,
  ): Promise<CurrencyRate[]> {
    const cached: (CurrencyRate | null)[] = await mapLimit(
      currencies,
      5,
      async (currency: Currency) => await this.cache.get<CurrencyRate>(`CURRENCY_${currency.code}`),
    );
    return cached.filter((cachedItem) => {
      if (!cachedItem) return false;
      return timestamp ? cachedItem.timestamp > timestamp : true;
    }) as CurrencyRate[];
  }

  async persistRates(currencies: Currency[]) {
    await mapLimit(currencies, 5, async (currency: Currency) =>
      this.cache.set(`CURRENCY_${currency.code}`, currency),
    );
  }

  async getRealtimeCurrencies(): Promise<Currency[] | null> {
    return this.cache.get<Currency[]>('CURRENCY_REALTIME');
  }

  async setRealtimeCurrencies(currencies: Currency[]) {
    await this.cache.set('CURRENCY_REALTIME', currencies, 365 * 24 * 3600);
    await this.coinApi.subscribe(currencies);
  }

  async handleCurrencyRateChanged(currencyRate: CurrencyRate) {
    await this.persistRates([currencyRate]);
    await this.feed.send(FeedEvent.CurrencyRate, currencyRate);
  }
}
