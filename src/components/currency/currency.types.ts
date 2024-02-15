import { CoinApiConfig } from '@bsgg/components/currency/coinApi';
import { OpenExchangeConfig } from '@bsgg/components/currency/openExchange';

export type CurrencyConfig = {
  coinApi: CoinApiConfig;
  openExchange: OpenExchangeConfig;
};

export type Currency = {
  code: string;
  isCrypto: boolean;
};

export type CurrencyRate = Currency & {
  rate: number;
  timestamp: number;
};

export type GetRatesOptions = {
  maxAge?: number;
};

export type CurrencyRateHandler = (currencyRate: CurrencyRate) => Promise<void>;
