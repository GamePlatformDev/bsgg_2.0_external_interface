import { SupplyToken } from './bitgo.types';

export const SupplyTokens: { [network: string]: SupplyToken } = {
  ETH: { decimals: 18, name: 'ETH', gasTank: true },
  POLYGON: { decimals: 18, name: 'MATIC', gasTank: true },
  TRON: { decimals: 6, name: 'TRX', gasTank: false },
  SOL: { decimals: 9, name: 'SOL', gasTank: false },
  ALGO: { decimals: 6, name: 'ALGO', gasTank: false },
  BSC: { decimals: 18, name: 'BSC', gasTank: true },
  AVAXC: { decimals: 18, name: 'AVAXC', gasTank: true },
  STELLAR: { decimals: 7, name: 'XLM', gasTank: false },
};
