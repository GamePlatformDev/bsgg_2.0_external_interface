import { rmqConfig } from '@bsgg/config';

export const PAYAZA_REQUEST = {
  queue: 'payaza.request',
  consumerTag: `payaza/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const PAYAZA_REQUEST_WORKER = {
  routingKey: `payaza.request.worker`,
};

export const PAYAZA_RESPONSE_INTERNAL = {
  queue: `payaza.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `payaza.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum PayazaRpcCommands {
  RequestDeposit = 'requestDeposit',
  RequestCashout = 'requestCashout',
  GetDepositStatus = 'getDepositStatus',
  GetCashoutStatus = 'getCashoutStatus',
  GetMerchantBalance = 'getMerchantBalance',
  GetTransactionDetails = 'getTransactionDetails',
  GenerateReport = 'generateReport',
  'CallBackHandler' = 'callBackHandler',
  'CashOutCallBackHandler' = 'cashOutCallBackHandler',
}

export const BANK_TRANSFER = 'nuban';

export const MOBILE_MONEY_TRANSFER = 'mobile_money';

export const GHS = 'GHS';

export const NGN = 'NGN';
