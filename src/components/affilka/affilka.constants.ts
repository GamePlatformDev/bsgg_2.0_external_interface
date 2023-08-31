import { rmqConfig } from '@bsgg/config';

export const AFFILKA_REQUEST = {
  queue: 'affilka.request',
  consumerTag: `affilka/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const AFFILKA_REQUEST_WORKER = {
  routingKey: `affilka.request.worker`,
};

export const AFFILKA_RESPONSE_INTERNAL = {
  queue: `affilka.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `affilka.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum AffilkaRpcCommands {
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
  'CashOutCallBackHandler' = 'cashOutCallBackHandler',
}
