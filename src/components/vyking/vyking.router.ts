import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import { CreditUserInput, CreditUserResponse, DebitUserInput, DebitUserResponse, GetUserBalanceInput, GetUserBalanceResponse } from './vyking.types';

export const VykingRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.get('/user/balance', {}, async (request, reply) => {
    const payload = request.body as GetUserBalanceInput
    const response = await (app.betswap as BetswapComponent).getUserBalance(payload);
    reply.code(200).send(response as GetUserBalanceResponse);
  });
  app.get('/user/debit', {}, async (request, reply) => {
    const payload = request.body as DebitUserInput
    const response = await (app.betswap as BetswapComponent).debitUser(payload);
    reply.code(200).send(response as DebitUserResponse);
  });
  app.get('/user/credit', {}, async (request, reply) => {
    const payload = request.body as CreditUserInput
    const response = await (app.betswap as BetswapComponent).creditUser(payload);
    reply.code(200).send(response as CreditUserResponse);
  });
};
