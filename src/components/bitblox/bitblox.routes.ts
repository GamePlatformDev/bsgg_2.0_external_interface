import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync, FastifyRequest, RequestGenericInterface } from 'fastify';

import { BitbloxUpdateTransactionInput, BitbloxUserResponse } from './bitblox.types';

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
    assetType: string;
  };
}

export const BitbloxRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.get<CallbackRequest>('/user', async (request: FastifyRequest<CallbackRequest>, reply) => {
    if (!app.bitblox) {
      return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
    }
    try {
      const authToken = request.headers.authorization?.replace('Bearer ', '') as string;
      const data = await app.bitblox.getUserData(authToken);
      reply.code(200).send(data);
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
        const authToken = request.headers.authorization?.replace('Bearer ', '') as string;
        const data = await app.bitblox.updateTransaction(
          request.body as BitbloxUpdateTransactionInput,
          authToken,
        );
        reply.code(200).send({ id: Number(data.id) });
      } catch (err) {
        console.error(err);
        reply.code(500).send({ message: (err as Error).message, code: 500 });
      }
    },
  );
};
