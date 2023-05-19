import { rmqConfig } from '@bsgg/config';

export const ASTRO_PAY_REQUEST = {
  queue: 'astro-pay.request',
  consumerTag: `astro-pay/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const ASTRO_PAY_REQUEST_WORKER = {
  queue: `astro-pay.request.worker`,
  consumerTag: `astro-pay.response.worker/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const ASTRO_PAY_RESPONSE = {
  queue: 'astro-pay.response',
};

export const ASTRO_PAY_RESPONSE_INTERNAL = {
  queue: `astro-pay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `astro-pay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum AstroPayRpcCommands {
  RequestDeposit = 'requestDeposit',
  RequestCashoutV1 = 'requestCashoutV1',
  RequestCashoutV2 = 'requestCashoutV2',
  GetDepositStatus = 'getDepositStatus',
  GetCashoutV1Status = 'getCashoutV1Status',
  GetCashoutV2Status = 'getCashoutV2Status',
  GetMerchantBalance = 'getMerchantBalance',
  GetTransactionDetails = 'getTransactionDetails',
  ValidateBankAccount = 'validateBankAccount',
  GenerateReport = 'generateReport',
  'CallBackHandler' = 'callBackHandler',
}
