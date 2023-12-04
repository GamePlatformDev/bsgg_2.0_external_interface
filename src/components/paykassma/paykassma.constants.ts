import config, { rmqConfig } from '@bsgg/config';

export const PAYKASSMA_PUBLIC_KEY = config.get('payKassma.apiKey');
export const PAYKASSMA_PRIVATE_KEY = config.get('payKassma.privateKey');

export const PAYKASSMA_REQUEST = {
  queue: 'paykassma.request',
  consumerTag: `paykassma/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const PAYKASSMA_REQUEST_WORKER = {
  routingKey: `paykassma.request.worker`,
};

export const PAYKASSMA_RESPONSE_INTERNAL = {
  queue: `paykassma.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `paykassma.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum PaykassmaRpcCommands {
  GetAvailablePaymentSystems = 'getAvailablePaymentSystems',
  CreatePayment = 'createPayment',
  ActivateAutomaticPayment = 'activateAutomaticPayment',
  ActivateManualPayment = 'activateManualPayment',
  GetDepositInfo = 'getDepositInfo',
  GetBalance = 'getBalance',
  GetTransactionStatus = 'getTransactionStatus',
  HashRedirectURLs = 'hashRedirectURLs',
  CreateWithdrawal = 'createWithdrawal',
  CallBackHandler = 'callBackHandler',
}
