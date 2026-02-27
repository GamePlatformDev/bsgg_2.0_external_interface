import { Currency, CurrencyRate, GetRatesOptions } from './currency.types';

export interface CurrencyInterface {
  init(): Promise<void>;
  getRates(currencies: Currency[], options?: GetRatesOptions): Promise<CurrencyRate[]>;
  getRate(currency: Currency): Promise<CurrencyRate>;
}
