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
  BTC: { id: 'btc', decimals: 8, name: 'BTC', gasTank: false, deposit: false, withdraw: false },
  TON: { id: 'ton', decimals: 9, name: 'TON', gasTank: false, deposit: false, withdraw: false },
  LTC: { id: 'ltc', decimals: 8, name: 'LTC', gasTank: false, deposit: false, withdraw: false },
};

export const TestBaseCoins: { [network: string]: BaseCoin } = {
  ETH: { id: 'hteth', decimals: 18, name: 'ETH', gasTank: true, deposit: false, withdraw: false },
  POLYGON: {
    id: 'tpolygon',
    decimals: 18,
    name: 'MATIC',
    gasTank: true,
    deposit: false,
    withdraw: false,
  },
  TRON: { id: 'ttrx', decimals: 6, name: 'TRX', gasTank: false, deposit: false, withdraw: false },
  SOL: { id: 'tsol', decimals: 9, name: 'SOL', gasTank: false, deposit: false, withdraw: false },
  ALGO: { id: 'talgo', decimals: 6, name: 'ALGO', gasTank: false, deposit: false, withdraw: false },
  BSC: { id: 'tbsc', decimals: 18, name: 'BSC', gasTank: true, deposit: false, withdraw: false },
  AVAXC: {
    id: 'tavaxc',
    decimals: 18,
    name: 'AVAXC',
    gasTank: true,
    deposit: false,
    withdraw: false,
  },
  STELLAR: {
    id: 'txlm',
    decimals: 7,
    name: 'XLM',
    gasTank: false,
    deposit: false,
    withdraw: false,
  },
  BTC: { id: 'tbtc', decimals: 8, name: 'BTC', gasTank: false, deposit: false, withdraw: false },
  TON: { id: 'tton', decimals: 9, name: 'TON', gasTank: false, deposit: false, withdraw: false },
  LTC: { id: 'tltc', decimals: 8, name: 'LTC', gasTank: false, deposit: false, withdraw: false },
};

export const AllTokenNetworks = new Set(['ETH', 'STELLAR', 'POLYGON', 'SOL', 'TRON', 'BSC']);
export const ConfirmationsCount: { [network: string]: number | undefined } = {
  BTC: 2,
};

export const MpcNetworks = new Set<string>(['TON']);

export const NetworkAddressMemoFields = new Map<string, string>([['TON', 'memoId']]);
