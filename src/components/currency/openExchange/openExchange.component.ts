import { Currency, CurrencyRate } from '@bsgg/components/currency';
import {
  OpenExchangeConfig,
  OpenExchangeRates,
} from '@bsgg/components/currency/openExchange/openExchange.types';
import axios, { AxiosInstance } from 'axios';

import { OpenExchangeInterface } from './openExchange.interface';

export class OpenExchangeComponent implements OpenExchangeInterface {
  private readonly client: AxiosInstance;
  constructor(config: OpenExchangeConfig) {
    this.client = axios.create({ baseURL: config.baseUrl });
    this.client.interceptors.request.use((c) => {
      c.params.app_id = config.apiKey;
      return c;
    });
  }

  async getRates(currencies: Currency[]): Promise<CurrencyRate[]> {
    if (!currencies.length) return [];
    const symbols = currencies.map(({ code }) => code);
    const { data } = await this.client.get<OpenExchangeRates>('/latest.json', {
      params: { symbols, base: 'USD' },
    });
    const { timestamp, rates } = data;
    const existing = currencies.filter(({ code }) => rates[code]);
    return existing.map((currency) => {
      const rate = 1 / rates[currency.code];
      return { ...currency, rate, timestamp };
    });
  }
}
