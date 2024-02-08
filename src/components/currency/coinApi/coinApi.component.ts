import { Currency, CurrencyRate, CurrencyRateHandler } from '@bsgg/components/currency';
import { Deferred } from '@bsgg/lib/deferred';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosError, AxiosInstance } from 'axios';
import dayjs from 'dayjs';
import { isNil, keyBy } from 'lodash';
import WebSocket from 'ws';

import { CoinApiInterface } from './coinApi.interface';
import { CoinApiConfig, CoinApiGetRatesResponse } from './coinApi.types';

export class CoinApiComponent implements CoinApiInterface {
  private readonly config: CoinApiConfig;
  private readonly restClient: AxiosInstance;
  private wsClient: WebSocket;
  private realtimeRateHandler: CurrencyRateHandler | null = null;
  private realtimeCurrencies: { [currencyCode: string]: boolean } = {};
  private readonly logger: Logger = new Logger('CoinApi');
  constructor(config: CoinApiConfig) {
    this.config = config;

    this.restClient = axios.create({
      baseURL: config.restUrl,
      headers: { 'X-CoinApi-Key': config.apiKey },
    });

    this.restClient.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        const { response } = error as AxiosError<{ message: string }>;
        const message = response?.data?.message ?? response?.statusText ?? error.message;
        const err = new Error(`${response?.status}: ${message}`);
        return Promise.reject(err);
      },
    );
  }

  async init() {
    await this.connectWS();
  }
  private connectWS(): Promise<boolean> {
    const ws = new WebSocket(this.config.wsUrl);
    const defer = new Deferred({ timeout: 10000 });
    ws.on('open', () => {
      this.logger.info('ws connection open');
      defer.resolve(true);
    });
    ws.on('message', (buffer) => {
      const payload = JSON.parse(buffer.toString('utf-8'));
      this.logger.debug('realtime message');
      // todo handle exchange rate message
      // todo handle reconnect message
      // todo handle heartbeat message
      // todo handle error message
    });
    ws.on('error', (error) => {
      this.logger.error(`ws error: ${error}`);
    });
    ws.on('close', (code, reason) => {
      this.logger.debug(`ws connection closed [${code}]: ${reason.toString('utf-8')}`);
    });

    this.wsClient = ws;
    return defer.promise as Promise<boolean>;
  }

  set rateHandler(handler: CurrencyRateHandler) {
    this.realtimeRateHandler = handler;
  }

  async subscribe(currencies: Currency[]) {
    const cryptoCurrencies = currencies.filter(({ isCrypto }) => isCrypto);
    const hasMissing = cryptoCurrencies.some((currency) => !this.realtimeCurrencies[currency.code]);
    if (!hasMissing) return;
    const realtimeCurrencies = { ...this.realtimeCurrencies };
    cryptoCurrencies.forEach((currency) => {
      realtimeCurrencies[currency.code] = true;
    });

    const payload = {
      type: 'hello',
      subscribe_data_type: ['exrate'],
      subscribe_filter_asset_id: Object.keys(realtimeCurrencies),
      subscribe_update_limit_ms_exrate: 1000,
      heartbeat: false,
      apikey: this.config.apiKey,
    };
    this.wsClient.send(JSON.stringify(payload));
    this.realtimeCurrencies = realtimeCurrencies;
  }

  async getRates(currencies: Currency[]): Promise<CurrencyRate[]> {
    if (!currencies.length) return [];
    const { data, headers } = await this.restClient.get<CoinApiGetRatesResponse>(
      '/exchangerate/USD',
      {
        params: {
          filter_asset_id: currencies.map(({ code }) => code).join(','),
          invert: true,
        },
      },
    );

    const [limit, remaining, cost, resetString] = [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Request-Cost',
      'X-RateLimit-Reset',
    ].map((header) => headers[header.toLowerCase()]);
    const resetDate = dayjs(resetString).format('YYYY-MM-DD HH:mm');
    if (remaining && limit)
      this.logger.debug(`Request cost: ${cost}. Limits: ${remaining}/${limit} by ${resetDate}`);

    const ratesMap = keyBy(data.rates, 'asset_id_quote');
    return currencies
      .filter(({ code }) => !isNil(ratesMap[code]))
      .map((currency) => {
        const { rate, time } = ratesMap[currency.code];
        const timestamp = dayjs(time).unix();
        return { ...currency, rate, timestamp };
      });
  }
}
