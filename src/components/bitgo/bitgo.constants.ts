import { BaseCoin } from './bitgo.types';

export const BaseCoins: { [network: string]: BaseCoin } = {
  ETH: { id: 'eth', decimals: 18, name: 'ETH', gasTank: true, deposit: false, withdraw: false },
  POLYGON: {
    id: 'polygon',
    decimals: 18,
    name: 'MATIC',
    gasTank: true,
    deposit: false,
    withdraw: false,
  },
  TRON: { id: 'trx', decimals: 6, name: 'TRX', gasTank: false, deposit: false, withdraw: false },
  SOL: { id: 'sol', decimals: 9, name: 'SOL', gasTank: false, deposit: false, withdraw: false },
  ALGO: { id: 'algo', decimals: 6, name: 'ALGO', gasTank: false, deposit: false, withdraw: false },
  BSC: { id: 'bsc', decimals: 18, name: 'BSC', gasTank: true, deposit: false, withdraw: false },
  AVAXC: {
    id: 'avaxc',
    decimals: 18,
    name: 'AVAXC',
    gasTank: true,
    deposit: false,
    withdraw: false,
  },
  STELLAR: { id: 'xlm', decimals: 7, name: 'XLM', gasTank: false, deposit: false, withdraw: false },
};
