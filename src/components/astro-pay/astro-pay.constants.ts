import { rmqConfig } from '@bsgg/config';

export const ASTRO_PAY_REQUEST = {
  queue: 'astro-pay.request',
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
}

export const ASTRO_PAY_RESPONSE = {
  queue: `astro-pay.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `astro-pay.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};
