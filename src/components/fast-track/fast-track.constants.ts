import { rmqConfig } from '@bsgg/config';

export const FAST_TRACK_PAY_REQUEST_WORKER = {
  routingKey: `fast-track.request.worker`,
};

export const FAST_TRACK_RESPONSE_INTERNAL = {
  queue: `fast-track.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
  exclusive: true,
  consumerTag: `fast-track.response.internal/${rmqConfig.clientId}.${rmqConfig.clientSeed}`,
};

export enum FASTrackRpcCommands {
  GetUserDetails = 'GetUserDetails',
  GetUserBlocks = 'GetUserBlocks',
  GetUserConsents = 'GetUserConsents',
  UpdateUserConsents = 'UpdateUserConsents',
  GetReconciliation = 'GetReconciliation',
  CreditBonus = 'GrantCrmDropBonus',
  CreditBonusFunds = 'CreditBonusFunds',
  GetBonusList = 'ListCrmDropBonuses',
}
