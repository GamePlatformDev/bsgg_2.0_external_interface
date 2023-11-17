import { FastifyReply, FastifyRequest } from 'fastify';
import { RpcMessagePayload } from '../common/rabbitmq/rabbitmq.types';
import {
  CommonErrorResponse,
  PlayerTokenResponse,
  PostrequestValidationInput,
  RegisterUserResponse,
} from './vyking.types';

export interface VykingComponentInterface {
  init(): Promise<void>;

  registerUser(payload: RpcMessagePayload): Promise<RegisterUserResponse | CommonErrorResponse>;

  playerToken(payload: RpcMessagePayload): Promise<PlayerTokenResponse | CommonErrorResponse>;

  preRequestValidation(request: FastifyRequest, reply: FastifyReply);

  authMiddleware(request: FastifyRequest, reply: FastifyReply);

  postRequestValidation({ body, response }: PostrequestValidationInput): Promise<boolean>;
}
