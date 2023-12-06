import { rmqConfig } from '@bsgg/config';

export const BITGO_REQUEST = {
  queue: 'bitgo.request',
  consumerTag: `bitgo/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const BITGO_REQUEST_WORKER = {
  routingKey: `bitgo.request.worker`,
};

export const BITGO_PAY_RESPONSE_INTERNAL = {
  queue: `bitgo.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `bitgo.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const BITGO_WITHDRAWAL_RESPONSE_INTERNAL = {
  queue: `bitgo.withdrawal.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `bitgo.withdrawal.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum BitgoRpcCommands {
  CreateAddress = 'createAddress',
  CreateDeposit = 'createDeposit',
  ResendCallback = 'resendCallback',
  CallBackHandler = 'callBackHandler',
  CreateWithdrawal = 'createWithdrawal',
  QueryBitgoAvailableCurrencies = 'queryBitgoAvailableCurrencies',
  QueryBitgoAvailableNetworks = 'queryBitgoAvailableNetworks',
}
