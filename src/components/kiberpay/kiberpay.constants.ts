import { rmqConfig } from '@bsgg/config';

export const KIBERPAY_REQUEST = {
  queue: 'kiberpay.request',
  consumerTag: `kiberpay/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const KIBERPAY_REQUEST_WORKER = {
  routingKey: `kiberpay.request.worker`,
};

export const KIBERPAY_RESPONSE_INTERNAL = {
  queue: `kiberpay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `kiberpay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum KiberpayRpcCommands {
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
