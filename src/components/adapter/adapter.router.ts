import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import {
  CreditUserInput,
  CreditUserResponse,
  UpdateBalanceInput,
  UpdateBalanceResponse,
  GetUserBalanceResponse,
  RollbackInput,
  RollbackResponse,
  TransferInput,
  TransferResponse,
} from '../betswap/betswap.types';
import { AdapterComponent } from './adapter.component';
import { schema } from './adapter.schema';
import { GetUserBalanceOriginalInput } from '@bsgg/components/adapter/adapter.types';
import { VykingTransactionTypesMap } from '@bsgg/constants/vyking';

export const AdapterRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/softswiss/play',
    {
      preHandler: [
        // (app.adapter as AdapterComponent).authMiddleware,
        (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.softswiss.play,
    },
    async (request, reply) => {
      // todo: add typings
      const body = request.body as any;
      console.log('/softswiss/play', JSON.stringify(body, null, 2));
      // const response = (await (app.betswap as BetswapComponent).getUserBalance(
      //   body,
      // )) as GetUserBalanceResponse;
      // await app.adapter?.postRequestValidation({ body, response });

      const response = {
        balance: 0,
        game_id: body.game_id,
        transactions: [] as any, // todo: add typings
      };
      if (body.actions) {
        // todo: proceed bet and win actions
        // todo: add typings
        try {
          for (let i = 0; i < body.actions.length; i++) {
            const action = body.actions[i];
            const creditUserPayload: UpdateBalanceInput = {
              id: body.game_id,
              userId: body.user_id,
              transferId: action.action_id,
              amount: action.amount,
              operation: action.action === 'bet' ? 'Debit' : 'Credit',
              purpose:
                action.action === 'bet'
                  ? VykingTransactionTypesMap.casinoBet
                  : VykingTransactionTypesMap.casinoWin,
            };

            const updateBalanceResponse: UpdateBalanceResponse = await (
              app.betswap as BetswapComponent
            ).updateBalance(creditUserPayload);
            console.log({ updateBalanceResponse });

            response.transactions.push({
              action_id: action.action_id,
              tx_id: updateBalanceResponse.transactionId,
            });
          }
        } catch (e: any) {
          // todo: rollback request.transactions
          if (e.message.includes('Insufficient funds')) {
            return reply.code(412).send({});
          }
        }
      }

      const getUserBalancePayload = { id: body.game_id, userId: body.user_id };
      try {
        const responseData = (await (app.betswap as BetswapComponent).getUserBalance(
          getUserBalancePayload,
        )) as GetUserBalanceResponse;
        response.balance = responseData.balance;
        console.log({ responseData });

        reply.code(200).send(response);
      } catch (e) {
        console.log({ error2: e });
      }
    },
  );
  /*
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
      const body = request.body as UpdateBalanceInput;
      console.log('/original/debit', JSON.stringify(body, null, 2));
      const response = (await (app.betswap as BetswapComponent).debitUser(
        body,
      )) as UpdateBalanceResponse;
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
      // const response = (await (app.betswap as BetswapComponent).transfer(body)) as TransferResponse;
      // await app.adapter?.postRequestValidation({ body, response });
      const response = {
        balance: 500 * 100,
        currency: 'USD',
      };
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
  */
};
