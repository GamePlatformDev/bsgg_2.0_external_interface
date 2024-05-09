import { rmqConfig } from '@bsgg/config';

export const AUTHORIZATION_REQUEST_WORKER = {
  routingKey: `authorization.request.worker`,
};

export const AUTHORIZATION_RESPONSE_INTERNAL = {
  queue: `authorization.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `authorization.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum AuthorizationRpcCommands {
  Register = 'register',
  ActivateAccount = 'activateAccount',
}
