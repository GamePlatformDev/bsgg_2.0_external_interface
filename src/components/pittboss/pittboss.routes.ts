import { AppServer } from '@bsgg/app.types';
import { PittbossComponent } from '@bsgg/components/pittboss/pittboss.component';
import {
  CashOutCallbackBody,
  TransactionCallbackBody,
} from '@bsgg/components/pittboss/pittboss.types';
import config from '@bsgg/config';
import crypto from 'crypto';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

const authMiddleware = async (request, reply, next) => {
  try {
    const { orderNo, amount, currency, status, sign: responseSignature } = request.body;
    const apiSecret = config.get('pittboss.secretKey');
    const dataToHash = [apiSecret, orderNo, amount, currency, status].join(';');
    const calculatedSignature = crypto.createHash('sha256').update(dataToHash).digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(calculatedSignature), Buffer.from(responseSignature))) {
      reply.code(403).send({ error: 'Verification failed' });
      return;
    }

    next();
  } catch (error) {
    reply.code(500).send({ error: 'Internal Server Error' });
  }
};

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
        code: { type: 'string' },
        sign: { type: 'string' },
        amount: { type: 'string' },
        expected_amount: { type: 'string' },
        payment_method: { type: 'string' },
        serial: { type: 'string' },
        status: { type: 'string' },
        orderNo: { type: 'string' },
        currency: { type: 'string' },
      },
      required: [
        'code',
        'sign',
        'amount',
        'expected_amount',
        'payment_method',
        'serial',
        'status',
        'orderNo',
        'currency',
      ],
    },
    headers: headersSchema,
  },
  cashoutCallback: {
    body: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        status: { type: 'string' },
        serial: { type: 'string' },
        amount: { type: 'string' },
        currency: { type: 'string' },
        info: { type: 'string' },
        reference: { type: 'string' },
        sign: { type: 'string' },
      },
      required: ['sign', 'orderNo'],
    },
    headers: headersSchema,
  },
};

export const PittbossRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      preHandler: authMiddleware,
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.pittboss as PittbossComponent).callBackHandler(
        request.body as TransactionCallbackBody,
      );
      reply.code(200).send(response);
    },
  );

  app.post(
    '/cashout-callback',
    {
      // preHandler: authMiddleware,
      schema: schema.cashoutCallback,
    },
    async (request, reply) => {
      const response = await (app.pittboss as PittbossComponent).cashOutCallBackHandler(
        request.body as CashOutCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
