import { AppServer } from '@bsgg/app.types';
import { CallbackBody, CashOutCallbackBody } from '@bsgg/components/vpay/vpay.types';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import { VpayComponent } from '@bsgg/components/vpay/vpay.component';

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
        txn_status: { type: 'string' },
        txn_order_id: { type: 'string' },
        txn_amount: { type: 'string' },
        response_time: { type: 'string' },
      },
      required: ['txn_status', 'txn_order_id'],
    },
    headers: headersSchema,
  },
  cashoutCallback: {
    body: {
      type: 'object',
      properties: {
        txn_status: { type: 'string' },
        txn_order_id: { type: 'string' },
        txn_amount: { type: 'string' },
        response_time: { type: 'string' },
      },
      required: ['txn_status', 'txn_order_id'],
    },
    headers: headersSchema,
  },
};

export const VpayRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.vpay as VpayComponent).callBackHandler(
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
      const response = await (app.vpay as VpayComponent).cashOutCallBackHandler(
        request.body as CashOutCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
