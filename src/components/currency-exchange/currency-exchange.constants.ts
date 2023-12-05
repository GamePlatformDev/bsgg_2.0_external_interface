import { rmqConfig } from '@bsgg/config';

export const CURRENCY_EXCHANGE_REQUEST = {
  queue: 'currency-exchange.request',
  consumerTag: `currency-exchange/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum CurrencyExchangeRpcCommands {
  CurrencyExchangeGetLatestCurrencyRates = 'getLatestCurrencyRates',
  CurrencyExchangeGetCryptoRates = 'getCryptoRates',
  CurrencyExchangeGetRates = 'getRates',
}
