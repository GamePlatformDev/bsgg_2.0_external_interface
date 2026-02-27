import { AppServer } from '@bsgg/app.types';
import { GR8Component } from '@bsgg/components/gr8/gr8.component';
import {
  GR8GetBalanceInput,
  GR8GetTransactionParams,
  GR8PerformTransactionBody,
  GR8PerformTransactionParams,
} from '@bsgg/components/gr8/gr8.types';
import { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';

async function authMiddleware(request: FastifyRequest, reply: FastifyReply) {
  const { gr8 } = request.server as AppServer;
  if (!gr8) {
    reply.code(502).send({ code: 502, message: 'Service Unavailable' });
    return;
  }
  // const apiKey = request.headers['x-api-key'] as string;
  const { ip } = request;
  const isAuthorized = gr8.authorizeRequest(ip);
  if (!isAuthorized) {
    reply.code(403).send({ code: 403, message: 'Forbidden' });
    return;
  }
}

export const GR8Router: FastifyPluginAsync = async (app: AppServer) => {
  app.get(
    '/keys/public',
    {
      // schema: userDetailsSchema,
      preHandler: [authMiddleware],
    },
    async (request: FastifyRequest, reply) => {
      const key = (app.gr8 as GR8Component).publicKey;
      reply.header('content-type', 'text/plain');
      reply.code(200).send(key);
    },
  );

  app.get(
    `/wallet/:playerId/balances`,
    {
      // schema: userDetailsSchema,
      preHandler: [authMiddleware],
    },
    async (request: FastifyRequest, reply) => {
      const balanceData = await (app.gr8 as GR8Component).getPlayerBalance(
        request.params as GR8GetBalanceInput,
      );
      const statusCode = balanceData.error ? 400 : 200;
      reply.code(statusCode).send(balanceData);
    },
  );

  app.post(
    `/wallet/:playerId/transactions`,
    {
      // schema: userDetailsSchema,
      preHandler: [authMiddleware],
    },
    async (request: FastifyRequest, reply) => {
      const txData = await (app.gr8 as GR8Component).performTransaction(
        request.params as GR8PerformTransactionParams,
        request.body as GR8PerformTransactionBody,
      );
      const statusCode = txData.error ? 400 : 200;

      reply.code(statusCode).send(txData);
    },
  );

  app.get(
    `/wallet/:playerId/transactions/:transactionId`,
    {
      // schema: userDetailsSchema,
      preHandler: [authMiddleware],
    },
    async (request: FastifyRequest, reply) => {
      const txData = await (app.gr8 as GR8Component).getTransaction(
        request.params as GR8GetTransactionParams,
      );
      let statusCode = txData.error ? 400 : 200;
      if (txData.error?.code === 'decline.rollback.nobetfound') {
        statusCode = 204;
      }

      reply.code(statusCode).send(txData);
    },
  );
};
