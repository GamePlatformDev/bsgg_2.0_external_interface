import config from '@bsgg/config';

import { RpcConfig } from './blockchain.types';

export const RPC_URLS: RpcConfig = {
  eth: {
    mainnet: config.get('blockchain.eth.mainnet'),
    testnet: config.get('blockchain.eth.testnet'),
  },
  bsc: {
    mainnet: config.get('blockchain.bsc.mainnet'),
    testnet: config.get('blockchain.bsc.testnet'),
  },
  trx: {
    mainnet: config.get('blockchain.trx.mainnet'),
    testnet: config.get('blockchain.trx.testnet'),
  },
};

export const ERC20_ABI = [
  {
    constant: true,
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    type: 'function',
  },
  {
    constant: true,
    inputs: [{ name: 'owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: 'balance', type: 'uint256' }],
    type: 'function',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'from',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'to',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'value',
        type: 'uint256',
      },
    ],
    name: 'Transfer',
    type: 'event',
  },
];

export enum BlockChainNetwork {
  trx = 'trx',
  eth = 'eth',
  bsc = 'bsc',
}

export const TRC20_ABI = [
  {
    constant: true,
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    payable: false,
    stateMutability: 'view',
    type: 'function',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: 'from', type: 'address' },
      { indexed: true, name: 'to', type: 'address' },
      { indexed: false, name: 'value', type: 'uint256' },
    ],
    name: 'Transfer',
    type: 'event',
  },
];
