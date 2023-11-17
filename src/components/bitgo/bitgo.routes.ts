import { AppServer } from '@bsgg/app.types';
import { TransactionCallbackBody } from '@bsgg/components/bitgo/bitgo.types';
import {
  FastifyPluginAsync,
  FastifyPluginOptions,
  FastifyRequest,
  RequestGenericInterface,
} from 'fastify';

import { BitgoComponent } from './bitgo.component';

interface CallbackRequest extends RequestGenericInterface {
  Body: TransactionCallbackBody;
}

export const BitgoRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post<CallbackRequest>('/webhook', async (request: FastifyRequest<CallbackRequest>, reply) => {
    console.log(request, 'fastify request');
    const response = await (app.bitgo as BitgoComponent).callBackHandler(request.body);
    reply.code(200).send(response);
  });
};
