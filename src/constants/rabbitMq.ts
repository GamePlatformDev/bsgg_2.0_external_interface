import { rmqConfig } from '@bsgg/config';

export const VYKING_REQUEST = {
  queue: 'vyking.request',
  consumerTag: `vyking/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const VYKING_RESPONSE = {
  queue: 'vyking.response',
};

// will be renamed to betswap.request most likely
export const BETSWAP_REQUEST = {
  queue: 'worker2.request',
};

export const BETSWAP_RESPONSE = {
  queue: `betswap.vyking.response/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  consumerTag: `betswap.vyking.response/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
};
