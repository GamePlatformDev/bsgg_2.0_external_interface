import { FastifyReply, FastifyRequest } from 'fastify';

import {
  PostRequestValidationInput,
  SoftswissError,
  SoftswissRequest,
  SoftswissResponse,
} from './softswiss.types';

export interface SoftswissComponentInterface {
  processPlay(request: SoftswissRequest): Promise<SoftswissResponse | SoftswissError>;

  preRequestValidation(request: FastifyRequest, reply: FastifyReply);

  postRequestValidation({ body, response }: PostRequestValidationInput): Promise<boolean>;

  checkSignature(payload: Buffer, signature: string): boolean;
}
