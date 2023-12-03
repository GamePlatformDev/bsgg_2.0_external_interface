import {
  ExchangeRates,
  TradeRecordREST,
} from '@bsgg/components/currency-exchange/currency-exchange.types';

export interface CurrencyExchangeInterface {
  getLatestCurrencyRates(currency: string): Promise<ExchangeRates>;

  getCryptoRates(currency: string, currencyRatio: string): Promise<TradeRecordREST>;

  getRates(
    type: 'currency' | 'crypto',
    currency: string,
    currencyRatio: string,
    realtime: boolean,
  ): Promise<unknown>;
}
