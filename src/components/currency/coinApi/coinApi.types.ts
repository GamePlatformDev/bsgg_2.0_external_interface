export type CoinApiConfig = {
  wsUrl: string;
  restUrl: string;
  apiKey: string;
  realtime: boolean;
};

export type CoinApiAssetRate = {
  time: string;
  asset_id_quote: string;
  rate: number;
};

export type CoinApiGetRatesResponse = {
  asset_id_base: string;
  rates: CoinApiAssetRate[];
};
