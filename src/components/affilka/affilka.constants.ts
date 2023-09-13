import { rmqConfig } from '@bsgg/config';

export const AFFILKA_REQUEST = {
  queue: `affilka.request.worker`,
  routingKey: `affilka.request.worker`,
  consumerTag: `affilka/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const AFFILKA_REQUEST_WORKER = {
  routingKey: `affilka.request.worker`,
};

export const AFFILKA_RESPONSE_INTERNAL = {
  queue: `affilka.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `affilka.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum AffilkaRpcCommands {
  AffilkaExportPlayers = 'AffilkaExportPlayers',
  AffilkaExportPlayerActivities = 'AffilkaExportPlayerActivities',
}
