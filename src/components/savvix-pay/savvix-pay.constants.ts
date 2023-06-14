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
