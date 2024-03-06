import { rmqConfig } from '@bsgg/config';

export const KIBERPAY_REQUEST_WORKER = {
  routingKey: `kiberpay.request.worker`,
};

export const KIBERPAY_RESPONSE_INTERNAL = {
  queue: `kiberpay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `kiberpay.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};
