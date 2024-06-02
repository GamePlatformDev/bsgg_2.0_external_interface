import { AppServer } from '@bsgg/app.types';
import { Mid88Component } from '@bsgg/components/mid88/mid88.component';
import { CallbackBody, CashOutCallbackBody } from '@bsgg/components/mid88/mid88.types';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

const headersSchema = {
  type: 'object',
  properties: {
    Signature: { type: 'string' },
  },
};

const schema = {
  depositCallback: {
    body: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        orderId: { type: 'string' },
        status: { type: 'string' },
        amount: { type: 'number' },
        currency: { type: 'string' },
        hash: { type: 'string' },
      },
      required: ['id', 'orderId', 'status', 'hash'],
    },
    headers: headersSchema,
  },

  cashoutCallback: {
    body: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        orderId: { type: 'string' },
        status: { type: 'string' },
        amount: { type: 'number' },
        currency: { type: 'number' },
        hash: { type: 'string' },
      },
      required: ['id', 'orderId', 'status', 'hash'],
    },
    headers: headersSchema,
  },
};

export const Mid88Router: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.mid88 as Mid88Component).callBackHandler(
        request.body as CallbackBody,
      );
      reply.code(200).send(response);
    },
  );
  app.post(
    '/cashout-callback',
    {
      schema: schema.cashoutCallback,
    },
    async (request, reply) => {
      const response = await (app.mid88 as Mid88Component).cashOutCallBackHandler(
        request.body as CashOutCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
