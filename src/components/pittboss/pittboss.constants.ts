import { rmqConfig } from '@bsgg/config';

export const PITTBOSS_REQUEST = {
  queue: 'pittboss.request',
  consumerTag: `pittboss/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const PITTBOSS_REQUEST_WORKER = {
  routingKey: `pittboss.request.worker`,
};

export const PITTBOSS_RESPONSE_INTERNAL = {
  queue: `pittboss.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `pittboss.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum PittBossRpcCommands {
  RequestDeposit = 'requestDeposit',
  RequestCashout = 'requestCashout',
  GetDepositStatus = 'getDepositStatus',
  GetCashoutStatus = 'getCashoutStatus',
  GetMerchantBalance = 'getMerchantBalance',
  GetTransactionDetails = 'getTransactionDetails',
  GetBankOptions = 'getBankOptions',
  'CallBackHandler' = 'callBackHandler',
  'CashOutCallBackHandler' = 'cashOutCallBackHandler',
}
