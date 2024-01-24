import { Currency, CurrencyRate } from '@bsgg/components/currency';

export interface CoinApiInterface {
  init(): Promise<void>;

  subscribe(currencies: Currency[]): Promise<void>;

  getRates(currencies: Currency[]): Promise<CurrencyRate[]>;
}
