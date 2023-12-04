import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import {
  CreditUserInput,
  CreditUserResponse,
  UpdateBalanceInput,
  UpdateBalanceResponse,
  GetUserBalanceInput,
  GetUserBalanceResponse,
  RollbackInput,
  RollbackResponse,
  TransferInput,
  TransferResponse,
} from '../betswap/betswap.types';
import { VykingComponent } from './vyking.component';
import { schema } from './vyking.schema';
import { VykingGetUserBalanceResponse } from '@bsgg/components/vyking/vyking.types';
import { VykingTransactionTypesMap } from '@bsgg/constants/vyking';

export const VykingRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/user/balance',
    {
      preHandler: [
        (app.vyking as VykingComponent).authMiddleware,
        (app.vyking as VykingComponent).preRequestValidation,
      ],
      schema: schema.user.balance,
    },
    async (request, reply) => {
      const body = request.body as GetUserBalanceInput;
      const getUserBalancePayload = { id: body.id, vykingId: body.userId };
      const responseData = (await (app.betswap as BetswapComponent).getUserBalance(
        getUserBalancePayload,
      )) as GetUserBalanceResponse;
      const response: VykingGetUserBalanceResponse = {
        id: responseData.id,
        userId: responseData.vykingId!, // change field
        balance: responseData.balance,
        timestamp: responseData.timestamp,
      };
      await app.vyking?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
  app.post(
    '/user/debit',
    {
      preHandler: [
        (app.vyking as VykingComponent).authMiddleware,
        (app.vyking as VykingComponent).preRequestValidation,
      ],
      schema: schema.user.debit,
    },
    async (request, reply) => {
      const body = request.body as UpdateBalanceInput;
      const { userId, vykingId, type, ...restBody } = body;
      const debitUserPayload: UpdateBalanceInput = {
        ...restBody,
        vykingId: userId, // change field
        purpose: VykingTransactionTypesMap[type!],
      };
      const response = (await (app.betswap as BetswapComponent).debitUser(
        debitUserPayload,
      )) as UpdateBalanceResponse;
      await app.vyking?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
  app.post(
    '/user/credit',
    {
      preHandler: [
        (app.vyking as VykingComponent).authMiddleware,
        (app.vyking as VykingComponent).preRequestValidation,
      ],
      schema: schema.user.credit,
    },
    async (request, reply) => {
      const body = request.body as UpdateBalanceInput;
      const { userId, vykingId, ...restBody } = body;
      const creditUserPayload: UpdateBalanceInput = {
        ...restBody,
        vykingId: userId, // change field
      };
      const response = (await (app.betswap as BetswapComponent).creditUser(
        creditUserPayload,
      )) as CreditUserResponse;
      await app.vyking?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
  app.post(
    '/user/transfer',
    {
      preHandler: [
        (app.vyking as VykingComponent).authMiddleware,
        (app.vyking as VykingComponent).preRequestValidation,
      ],
      schema: schema.user.transfer,
    },
    async (request, reply) => {
      const body = request.body as TransferInput;
      const response = (await (app.betswap as BetswapComponent).transfer(body)) as TransferResponse;
      await app.vyking?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
  app.post(
    '/user/rollback',
    {
      preHandler: [
        (app.vyking as VykingComponent).authMiddleware,
        (app.vyking as VykingComponent).preRequestValidation,
      ],
      schema: schema.user.rollback,
    },
    async (request, reply) => {
      const body = request.body as RollbackInput;
      const response = (await (app.betswap as BetswapComponent).rollback(body)) as RollbackResponse;
      await app.vyking?.postRequestValidation({ body, response });
      reply.code(200).send(response);
    },
  );
};
