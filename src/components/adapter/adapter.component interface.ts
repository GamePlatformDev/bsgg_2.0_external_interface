import { FastifyReply, FastifyRequest } from 'fastify';

import {
  PostRequestValidationInput,
  SoftswissError,
  SoftswissRequest,
  SoftswissResponse,
} from './adapter.types';

export interface AdapterComponentInterface {
  processPlay(request: SoftswissRequest): Promise<SoftswissResponse | SoftswissError>;

  preRequestValidation(request: FastifyRequest, reply: FastifyReply);

  authMiddleware(request: FastifyRequest, reply: FastifyReply);

  postRequestValidation({ body, response }: PostRequestValidationInput): Promise<boolean>;
}
