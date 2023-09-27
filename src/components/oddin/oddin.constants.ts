import { rmqConfig } from '@bsgg/config';

export const ODDIN_REQUEST = {
  queue: 'oddin.request',
  consumerTag: `oddin/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export const ODDIN_RESPONSE = {
  queue: `oddin.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `oddin.response.backend/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum OddinRpcCommands {
  GetUser = 'GetUser',
  OddinDebitUser = 'OddinDebitUser',
  OddinCreditUser = 'OddinCreditUser',
}
