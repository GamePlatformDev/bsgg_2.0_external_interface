import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync, FastifyRequest, RequestGenericInterface } from 'fastify';
import config from '@bsgg/config';

import { BitbloxUserResponse } from './bitblox.types';

interface CallbackRequest extends RequestGenericInterface {
  Body: BitbloxUserResponse;
}

interface BitbloxTransactionCallback extends RequestGenericInterface {
  Body: {
    userId: string;
    contestId: string;
    entryId: string;
    type: 'add' | 'refund' | 'payout' | 'loss';
    amount: number;
    description: string;
  };
}

export const BitbloxRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.get<CallbackRequest>('/user', async (request: FastifyRequest<CallbackRequest>, reply) => {
    if (!app.bitblox) {
      return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
    }
    try {
      const authToken = request.headers.authorization?.replace('Bearer ', '') as string;
      const { data } = await app.bitblox.user(authToken);
      reply.code(200).send({
        ...data,
      });
    } catch (err) {
      reply.code(500).send({ message: (err as Error).message, code: 500 });
    }
  });

  app.post<BitbloxTransactionCallback>(
    '/update_transaction',
    async (request: FastifyRequest<BitbloxTransactionCallback>, reply) => {
      if (!app.bitblox) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      try {
        const xApiKey = request.headers['x-api-key'];
        const envBitbloxApiKey = config.get('bitbloxApiKey');
        if (xApiKey !== envBitbloxApiKey) {
          return reply.code(401).send({ message: 'Unauthorized', code: 401 });
        }
        const response = await app.bitblox.updateTransaction(request.body);
        reply.code(200).send({ id: response.id });
      } catch (err) {
        reply.code(500).send({ message: (err as Error).message, code: 500 });
      }
    },
  );
};
