import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import { CreditUserInput, CreditUserResponse, DebitUserInput, DebitUserResponse, GetUserBalanceInput, GetUserBalanceResponse, RollbackInput, RollbackResponse, TransferInput, TransferResponse } from '../betswap/betswap.types';
import { VykingComponent } from './vyking.component';
import { schema } from './vyking.schema';

export const VykingRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post('/user/balance', {
    preHandler: [
      (app.vyking as VykingComponent).authMiddleware,
      (app.vyking as VykingComponent).preRequestValidation
    ],
    schema: schema.user.balance
  }, async (request, reply) => {
    const body = request.body as GetUserBalanceInput;
    const response = await (app.betswap as BetswapComponent).getUserBalance(body) as GetUserBalanceResponse;

    console.log('balance >>>>>>>> start');
    console.log('input', body);
    console.log('response', response);
    console.log('balance >>>>>>>> end');

    await app.vyking?.postRequestValidation({ body, response });
    reply.code(200).send(response);
  });
  app.post('/user/debit', {
    preHandler: [
      (app.vyking as VykingComponent).authMiddleware,
      (app.vyking as VykingComponent).preRequestValidation
    ],
    schema: schema.user.debit
  }, async (request, reply) => {
    const body = request.body as DebitUserInput;
    const response = await (app.betswap as BetswapComponent).debitUser(body) as DebitUserResponse;
    await app.vyking?.postRequestValidation({ body, response });
    reply.code(200).send(response);
  });
  app.post('/user/credit', {
    preHandler: [
      (app.vyking as VykingComponent).authMiddleware,
      (app.vyking as VykingComponent).preRequestValidation
    ],
    schema: schema.user.credit
  }, async (request, reply) => {
    const body = request.body as CreditUserInput;
    const response = await (app.betswap as BetswapComponent).creditUser(body) as CreditUserResponse;

    console.log('credit >>>>>>>> start');
    console.log('input', body);
    console.log('response', response);
    console.log('credit >>>>>>>> end');

    await app.vyking?.postRequestValidation({ body, response });
    reply.code(200).send(response);
  });
  app.post('/user/transfer', {
    preHandler: [
      (app.vyking as VykingComponent).authMiddleware,
      (app.vyking as VykingComponent).preRequestValidation
    ],
    schema: schema.user.transfer
  }, async (request, reply) => {
    const body = request.body as TransferInput;
    const response = await (app.betswap as BetswapComponent).transfer(body) as TransferResponse;

    console.log('transfer >>>>>>>> start');
    console.log('input', body);
    console.log('response', response);
    console.log('transfer >>>>>>>> end');

    await app.vyking?.postRequestValidation({ body, response });
    reply.code(200).send(response);
  });
  app.post('/user/rollback', {
    preHandler: [
      (app.vyking as VykingComponent).authMiddleware,
      (app.vyking as VykingComponent).preRequestValidation
    ],
    schema: schema.user.rollback
  }, async (request, reply) => {
    const body = request.body as RollbackInput;
    const response = await (app.betswap as BetswapComponent).rollback(body) as RollbackResponse;
    
    console.log('rollback >>>>>>>> start');
    console.log('input', body);
    console.log('response', response);
    console.log('rollback >>>>>>>> end');
    
    await app.vyking?.postRequestValidation({ body, response });
    reply.code(200).send(response);
  });
};
