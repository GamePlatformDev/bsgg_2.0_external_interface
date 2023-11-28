import { AppServer } from '@bsgg/app.types';
import { PayazaComponent } from '@bsgg/components/payaza/payaza.component';
import {
  CashOutCallbackBody,
  TransactionCallbackBody,
} from '@bsgg/components/payaza/payaza.types';
import config from '@bsgg/config';
import crypto from 'crypto';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

const secretKey = config.get('payaza.secretKey');

const authMiddleware = async (request, reply, next) => {
  const signature = request.headers['signature'];
  const payload = JSON.stringify(request.body);

  if (!signature) {
    reply.code(403);
    throw new Error('Not authorized');
  }

  // Generate HMAC SHA256 hash of the payload with the secretKey
  const hmac = crypto.createHmac('sha256', secretKey);
  hmac.update(payload);
  const generatedSignature = hmac.digest('hex');

  // Compare the generated signature with the signature from request headers
  if (generatedSignature !== signature) {
    reply.code(403);
    throw new Error('Signature verification failed');
  }

  next();
};

const headersSchema = {
  type: 'object',
  properties: {
    Signature: { type: 'string' },
  },
  required: ['Signature'],
};

const schema = {
  depositCallback: {
    body: {
      type: 'object',
      properties: {
        statusOk: { type: 'boolean' },
        message: { type: 'string' },
        debugMessage: { type: 'string' },
        description: { type: 'string' },
        waitForNotification: { type: 'boolean' },
        transactionReference: { type: 'string', maxLength: 128 },
        customerReference: { type: 'string', maxLength: 128 },
        do3dsAuth: { type: 'boolean' },
        paymentCompleted: { type: 'boolean' },
        amountPaid: { type: 'number' },
        valueAmount: { type: 'number' }
      },
      required: [
        'statusOk',
        'message',
        'debugMessage',
        'description',
        'waitForNotification',
        'transactionReference',
        'customerReference',
        'do3dsAuth',
        'paymentCompleted',
        'amountPaid',
        'valueAmount'
      ],
    },
    headers: headersSchema,
  },

  cashoutCallback : {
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
            bank_name: { type: 'string' }
          },
          required: ['account_name', 'account_number', 'bank_name']
        },
        initiated_date: { type: 'string', format: 'date-time' },
        current_status_date: { type: 'string', format: 'date-time' }
      },
      required: ['transaction_reference', 'transaction_status', 'transaction_fee', 'amount_received', 'sent_to', 'initiated_date', 'current_status_date']
    },
    headers: headersSchema,
  },

};

export const PayazaRouter: FastifyPluginAsync = async (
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
      const response = await (app.payaza as PayazaComponent).callBackHandler(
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
      const response = await (app.payaza as PayazaComponent).cashOutCallBackHandler(
        request.body as CashOutCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
