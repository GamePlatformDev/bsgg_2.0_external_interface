import { Currency, CurrencyRate } from '@bsgg/components/currency';

export interface OpenExchangeInterface {
  getRates(currencies: Currency[]): Promise<CurrencyRate[]>;
}
