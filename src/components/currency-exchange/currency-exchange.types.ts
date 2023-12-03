export interface ExchangeRates {
  rates: { [key: string]: number };
  base: string;
  date: string;
}

export type TradeRecord = {
  time_exchange: string; // ISO date-time string
  time_coinapi: string; // ISO date-time string
  uuid: string; // UUID string
  price: number; // Floating-point number
  size: number; // Floating-point number
  taker_side: 'BUY' | 'SELL'; // Union type for BUY or SELL
  symbol_id: string; // String
  sequence: number; // Integer
  type: 'trade'; // Literal type 'trade'
};

export type TradeRecordREST = {
  time: string;
  asset_id_base?: string;
  asset_id_quote: string;
  rate: number;
};
