import { rmqConfig } from '@bsgg/config';

export const VYKING_REQUEST = {
  queue: 'vyking.request',
  consumerTag: `vyking/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

// will be renamed to betswap.request most likely
export const BETSWAP_REQUEST = {
  exchange: 'worker2.request',
  routingKey: 'worker2.request',
};

export const BETSWAP_RESPONSE = {
  queue: `betswap.vyking.response/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  consumerTag: `betswap.vyking.response/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
};

export const EXTERNAL_REQUEST = {
  exchange: 'external.request',
  routingKey: 'external.request',
  queue: `external.request/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  consumerTag: `external.request/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
};
