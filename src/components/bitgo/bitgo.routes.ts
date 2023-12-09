import { AppServer } from '@bsgg/app.types';
import { TransferEventBody } from '@bsgg/components/bitgo/bitgo.types';
import {
  FastifyPluginAsync,
  FastifyPluginOptions,
  FastifyRequest,
  RequestGenericInterface,
} from 'fastify';

import { BitgoComponent } from './bitgo.component';

interface CallbackRequest extends RequestGenericInterface {
  Body: TransferEventBody;
}

export const BitgoRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post<CallbackRequest>('/webhook', async (request: FastifyRequest<CallbackRequest>, reply) => {
    console.log(request, 'fastify request');
    if (!app.bitgo) {
      return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
    }
    try {
      const response = await app.bitgo.processTransferEvent(request.body);
      reply.code(200).send(response);
    } catch (err) {
      reply.code(500).send({ message: (err as Error).message, code: 500 });
    }
  });
};
