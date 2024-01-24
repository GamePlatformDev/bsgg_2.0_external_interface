export type OpenExchangeConfig = {
  apiKey: string;
  baseUrl: string;
};

export type OpenExchangeRates = {
  disclaimer: string;
  licence: string;
  timestamp: number;
  base: string;
  rates: { [symbol: string]: number };
};
