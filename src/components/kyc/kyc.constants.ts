import { rmqConfig } from '@bsgg/config';

export const KYC_REQUEST = {
  queue: 'kyc.request',
  consumerTag: `kyc/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const KYC_REQUEST_WORKER = {
  routingKey: `kyc.request.worker`,
};

export const KYC_RESPONSE_INTERNAL = {
  queue: `kyc.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `kyc.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum KYCRpcCommands {
  HandleWebhook = 'handleWebhook',
  WebhookHandler = 'webhookHandler',
}
