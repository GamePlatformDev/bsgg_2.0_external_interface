import { rmqConfig } from '@bsgg/config';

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

export const BETSWAP_FEED = {
  exchange: 'platform2.feed',
  type: 'fanout',
  queue: `platform2.feed.external/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  consumerTag: `platform2.feed.external/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  routingKey: 'platform2.feed',
  exclusive: true,
};

export const EXTERNAL_REQUEST = {
  exchange: 'external.request',
  routingKey: 'external.request',
  queue: `external.request/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  consumerTag: `external.request/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
};

export const BITBLOX_REQUEST = {
  exchange: 'bitblox.request',
  routingKey: 'bitblox.request',
};

export const BITBLOX_RESPONSE = {
  exchange: 'bitblox.response.backend',
  routingKey: 'bitblox.response.backend',
  queue: `bitblox.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  consumerTag: `bitblox.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
};
