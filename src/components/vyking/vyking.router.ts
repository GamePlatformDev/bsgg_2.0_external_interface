import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import config from '../../config/env';
import { CreditUserInput, CreditUserResponse, DebitUserInput, DebitUserResponse, GetUserBalanceInput, GetUserBalanceResponse, ProcessTransactionsInput, ProcessTransactionsResponse } from '../betswap/betswap.types';
import { schema } from './vyking.schema';

const authMiddleware = async (request, reply, next) => {
  const apiKey = request.headers['x-api-key'];
  if (!apiKey) {
    reply.code(400).send({ id: request.body.id, error: {} });
  }

  if (apiKey !== config.get('api_key_for_viking')) {
    reply.code(401).send({ id: request.body.id, error: {} });
  }
  next();
};

export const VykingRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post('/user/balance', {
    preHandler: authMiddleware,
    schema: schema.user.balance
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).getUserBalance(request.body as GetUserBalanceInput);
    reply.code(200).send(response as GetUserBalanceResponse);
  });
  app.post('/user/debit', {
    preHandler: authMiddleware,
    schema: schema.user.debit
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).debitUser(request.body as DebitUserInput);
    reply.code(200).send(response as DebitUserResponse);
  });
  app.post('/user/credit', {
    preHandler: authMiddleware,
    schema: schema.user.credit
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).creditUser(request.body as CreditUserInput);
    reply.code(200).send(response as CreditUserResponse);
  });
  app.post('/user/processTransactions', {
    preHandler: authMiddleware,
    schema: schema.user.processTransactions
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).processTransactions(request.body as ProcessTransactionsInput);
    reply.code(200).send(response as ProcessTransactionsResponse);
  });
};
