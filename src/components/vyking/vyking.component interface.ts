import { RpcMessagePayload } from '../rabbitmq/rabbitmq.types';
import { CommonErrorResponse, PlayerTokenResponse, RegisterUserResponse } from './vyking.types';

export interface VykingComponentInterface {
  init(): Promise<void>
  registerUser(payload: RpcMessagePayload): Promise<RegisterUserResponse | CommonErrorResponse>
  playerToken(payload: RpcMessagePayload): Promise<PlayerTokenResponse | CommonErrorResponse>
}
