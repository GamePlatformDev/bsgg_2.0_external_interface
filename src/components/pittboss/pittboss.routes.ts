import { AppServer } from '@bsgg/app.types';
import { PittbossComponent } from '@bsgg/components/pittboss/pittboss.component';
import {
  CashOutCallbackBody,
  TransactionCallbackBody,
} from '@bsgg/components/pittboss/pittboss.types';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import crypto from 'crypto';
import config from '@bsgg/config';

const authMiddleware = async (request, reply, next) => {
  try {
    // Extracting values from the request body
    const { orderNo, orderAmount, currency, status, sign: responseSignature } = request.body;
    const apiSecret: string = config.get('pittboss.secretKey');
    const dataToHash: string = [apiSecret, orderNo, orderAmount, currency, status].join(';');
    const calculatedSignature: string = crypto
      .createHash('sha256')
      .update(dataToHash)
      .digest('hex');

    // Check if the signatures match
    if (calculatedSignature !== responseSignature) {
      reply.code(403).send({ error: 'Verification failed' });
      return;
    }

    // Proceed to the next middleware if verification is successful
    next();
  } catch (error) {
    // Handle any unexpected errors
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
        transaction_reference: { type: 'string' },
        transaction_status: { type: 'string' },
        transaction_fee: { type: 'number' },
        amount_received: { type: 'number' },
        sent_to: {
          type: 'object',
          properties: {
            account_name: { type: 'string' },
            account_number: { type: 'string' },
            bank_name: { type: 'string' },
          },
          required: ['account_name', 'account_number', 'bank_name'],
        },
        initiated_date: { type: 'string', format: 'date-time' },
        current_status_date: { type: 'string', format: 'date-time' },
      },
      required: [
        'transaction_reference',
        'transaction_status',
        'transaction_fee',
        'amount_received',
        'sent_to',
        'initiated_date',
        'current_status_date',
      ],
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
      preHandler: authMiddleware,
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
