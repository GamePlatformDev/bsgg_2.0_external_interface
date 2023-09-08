import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import {
  CreditUserInput,
  CreditUserResponse,
  DebitUserInput,
  DebitUserResponse,
  RollbackInput,
  RollbackResponse,
  TransferInput,
  TransferResponse,
} from '../betswap/betswap.types';
import { AdapterComponent } from './adapter.component';
import { schema } from './adapter.schema';
import { GetUserBalanceOriginalInput } from '@bsgg/components/adapter/adapter.types';

export const AdapterRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/original/balance',
    {
      preHandler: [
        (app.adapter as AdapterComponent).authMiddleware,
        (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.original.balance,
    },
    async (request, reply) => {
      const body = request.body as GetUserBalanceOriginalInput;
      console.log('/original/balance', JSON.stringify(body, null, 2));
      // const response = (await (app.betswap as BetswapComponent).getUserBalance(
      //   body,
      // )) as GetUserBalanceResponse;
      // await app.adapter?.postRequestValidation({ body, response });
      const response = {
        balance: 500 * 100,
        currency: body.currency || 'USD',
      };
      reply.code(200).send(response);
    },
  );
  app.post(
    '/original/debit',
    {
      preHandler: [
        (app.adapter as AdapterComponent).authMiddleware,
        (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.original.debit,
    },
    async (request, reply) => {
      const body = request.body as DebitUserInput;
      console.log('/original/debit', JSON.stringify(body, null, 2));
      const response = (await (app.betswap as BetswapComponent).debitUser(
        body,
      )) as DebitUserResponse;
      await app.adapter?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
  app.post(
    '/original/credit',
    {
      preHandler: [
        (app.adapter as AdapterComponent).authMiddleware,
        (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.original.credit,
    },
    async (request, reply) => {
      const body = request.body as CreditUserInput;
      console.log('/original/credit', JSON.stringify(body, null, 2));
      const response = (await (app.betswap as BetswapComponent).creditUser(
        body,
      )) as CreditUserResponse;
      await app.adapter?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
  app.post(
    '/original/transfer',
    {
      preHandler: [
        (app.adapter as AdapterComponent).authMiddleware,
        (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.original.transfer,
    },
    async (request, reply) => {
      const body = request.body as TransferInput;
      console.log('/original/transfer', JSON.stringify(body, null, 2));
      const response = (await (app.betswap as BetswapComponent).transfer(body)) as TransferResponse;
      await app.adapter?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
  app.post(
    '/original/rollback',
    {
      preHandler: [
        (app.adapter as AdapterComponent).authMiddleware,
        (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.original.rollback,
    },
    async (request, reply) => {
      const body = request.body as RollbackInput;
      console.log('/original/rollback', JSON.stringify(body, null, 2));
      const response = (await (app.betswap as BetswapComponent).rollback(body)) as RollbackResponse;
      await app.adapter?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
};
