import { AppServer } from '@bsgg/app.types';
import { AstroPayComponent } from '@bsgg/components/astro-pay/astro-pay.component';
import {
  CashOutCallbackBody,
  TransactionCallbackBody,
} from '@bsgg/components/astro-pay/astro-pay.types';
import config from '@bsgg/config';
import crypto from 'crypto';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

const secretKey = config.get('astroPay.secretKey');

const authMiddleware = async (request, reply, next) => {
  const signature = request.headers['signature'];
  const payload = JSON.stringify(request.body);

  if (!signature) {
    reply.code(403).send({ error: 'Not authorized' });
    throw new Error('Not authorized');
  }

  // Generate HMAC SHA256 hash of the payload with the secretKey
  const hmac = crypto.createHmac('sha256', secretKey);
  hmac.update(payload);
  const generatedSignature = hmac.digest('hex');

  // Compare the generated signature with the signature from request headers
  if (generatedSignature !== signature) {
    reply.code(403).send({ error: 'Signature verification failed' });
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
        deposit_external_id: { type: 'string', maxLength: 128 },
        merchant_deposit_id: { type: 'string', maxLength: 256 },
        deposit_user_id: { type: 'string', maxLength: 32 },
        merchant_user_id: { type: 'string', maxLength: 64 },
        status: { type: 'string', maxLength: 32 },
        end_status_date: { type: 'string', format: 'date-time' },
      },
      required: [
        'deposit_external_id',
        'merchant_deposit_id',
        'merchant_user_id',
        'status',
        'end_status_date',
      ],
    },
    headers: headersSchema,
  },
  cashoutCallback: {
    body: {
      type: 'object',
      properties: {
        merchant_cashout_id: { type: 'string', maxLength: 128 },
        cashout_user_id: { type: 'string', maxLength: 64 },
        status: { type: 'string', maxLength: 32 },
        end_status_date: { type: 'string', format: 'date-time' },
        cashout_id: { type: 'string', maxLength: 64 },
      },
      required: ['merchant_cashout_id', 'status', 'cashout_id'],
    },
    headers: headersSchema,
  },
};

export const AstroPayRouter: FastifyPluginAsync = async (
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
      console.log('AstroPay Request body callback: ', request.body);
      try {
        const response = await (app.astroPay as AstroPayComponent).callBackHandler(
          request.body as TransactionCallbackBody,
        );
        if (!reply.sent) {
          reply.code(200).send(response);
        }
      } catch (err) {
        console.error('Error in  /astro-pay/callback:', err);
        if (!reply.sent) {
          reply.code(500).send({ error: 'Internal Server Error' });
        }
      }
    },
  );

  app.post(
    '/cashout-callback',
    {
      preHandler: authMiddleware,
      schema: schema.cashoutCallback,
    },
    async (request, reply) => {
      console.log('AstroPay Request body cashout-callback: ', request.body);
      try {
        const response = await (app.astroPay as AstroPayComponent).cashOutCallBackHandler(
          request.body as CashOutCallbackBody,
        );
        if (!reply.sent) {
          reply.code(200).send(response);
        }
      } catch (err) {
        console.error('Error in /astro-pay/cashout-callback:', err);
        if (!reply.sent) {
          reply.code(500).send({ error: 'Internal Server Error' });
        }
      }
    },
  );
};
