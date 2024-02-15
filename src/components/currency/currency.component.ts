import { FeedComponent, FeedEvent } from '@bsgg/components/common/feed';
import { RedisComponent } from '@bsgg/components/common/redis';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import Cache from '@bsgg/lib/cache';
import { mapLimit } from 'async';
import dayjs from 'dayjs';
import { groupBy, keyBy } from 'lodash';

import { CoinApiComponent } from './coinApi';
import { Currency, CurrencyConfig, CurrencyRate, GetRatesOptions } from './currency.types';
import { OpenExchangeComponent } from './openExchange';
import { CurrencyExceptions } from '@bsgg/components/currency/currency.constants';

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

  async getRates(currencies: Currency[], options?: GetRatesOptions): Promise<CurrencyRate[]> {
    const { maxAge = null } = options ?? {};
    const timestamp = maxAge ? dayjs().subtract(maxAge, 's').unix() : null;
    const cached = await this.retrieveCachedRates(currencies, timestamp);
    const cacheMap = keyBy(cached, 'code');
    const uncached = currencies.filter((currency) => !cacheMap[currency.code]);
    const { coinApi, openExchange } = groupBy(
      uncached,
      ({ isCrypto, code }) => CurrencyExceptions[code] ?? (isCrypto ? 'coinApi' : 'openExchange'),
    );
    const [openExchangeRates, coinApiRates] = await Promise.all([
      this.openExchange.getRates(openExchange ?? []),
      this.coinApi.getRates(coinApi ?? []),
    ]);
    const freshEntries = openExchangeRates.concat(coinApiRates);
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
