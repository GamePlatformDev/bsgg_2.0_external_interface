import { rmqConfig } from '@bsgg/config';

export const ODDIN_REQUEST = {
  queue: 'oddin.request',
  consumerTag: `oddin/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const ODDIN_REQUEST_WORKER = {
  routingKey: `oddin.request.worker`,
};

export const ODDIN_REQUEST_BACKEND = {
  exchange: `oddin.request.backend`,
  routingKey: `oddin.request.backend`,
};

export const ODDIN_RESPONSE = {
  queue: `oddin.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `oddin.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const ODDIN_RESPONSE_INTERNAL = {
  queue: `oddin.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `oddin.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum OddinRpcCommands {
  GetUserByJWT = 'getUserByJWT',
  DebitUser = 'debitUser',
  CreditUser = 'creditUser',
}
