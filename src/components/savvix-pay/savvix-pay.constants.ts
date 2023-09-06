import { RpcConfig } from '@bsgg/components/savvix-pay/savvix-pay.types';
import { rmqConfig } from '@bsgg/config';

export const SAVVIX_PAY_REQUEST = {
  queue: 'savvix-pay.request',
  consumerTag: `savvix-pay/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const SAVVIX_PAY_REQUEST_WORKER = {
  routingKey: `savvix-pay.request.worker`,
};

export const SAVVIX_PAY_RESPONSE_INTERNAL = {
  queue: `savvix-pay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `savvix-pay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum SavvixPayRpcCommands {
  CreateGenericAddress = 'createGenericAddress',
  GetAllAddresses = 'getAllAddresses',
  GetAllDepositRecords = 'getAllDepositRecords',
  SubmitDepositRequest = 'submitDepositRequest',
  GetAllDepositRequests = 'getAllDepositRequests',
  CreateWithdrawal = 'createWithdrawal',
  GetAllWithdrawalOrders = 'getAllWithdrawalOrders',
  GetAllGatheringDetails = 'getAllGatheringDetails',
  ResendCallback = 'resendCallback',
  CheckGasTankBalance = 'checkGasTankBalance',
  CheckSupportNetwork = 'checkSupportNetwork',
  QueryBalances = 'queryBalances',
  QuerySupportedCurrencies = 'querySupportedCurrencies',
  CallBackHandler = 'callBackHandler',
}

export const RPC_URLS: RpcConfig = {
  eth: {
    mainnet: 'https://ethereum.publicnode.com',
    testnet: 'https://ethereum-sepolia.blockpi.network/v1/rpc/public',
  },
  bsc: {
    mainnet: 'https://bsc-dataseed.binance.org',
    testnet: 'https://data-seed-prebsc-1-s1.binance.org:8545',
  },
  trx: {
    mainnet: 'https://api.trongrid.io',
    testnet: 'https://api.shasta.trongrid.io',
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

export enum SavvixPayNetwork {
  trx = 'trx',
  eth = 'eth',
  bsc = 'bsc',
}
