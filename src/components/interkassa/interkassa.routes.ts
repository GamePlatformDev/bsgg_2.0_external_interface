import * as console from 'node:console';

import { AppServer } from '@bsgg/app.types';
import { CashOutCallbackBody } from '@bsgg/components/interkassa';
import { InterkassaComponent } from '@bsgg/components/interkassa/interkassa.component';
import { CallbackBody } from '@bsgg/components/interkassa/interkassa.types';
import config from '@bsgg/config';
import * as crypto from 'crypto';
import { FastifyPluginAsync, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';

const secretKey = config.get('interkassa.payoutSecret');

// Constant time comparison to prevent timing attacks
const timingSafeCompare = (a: string, b: string): boolean => {
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
};

const authMiddleware = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
  const requestBody = request.body as CallbackBody;

  console.log('Request body:', requestBody);

  const { ik_sign, ...requestParams } = requestBody;

  const sortedKeys = Object.keys(requestParams)
    .filter((key) => key.startsWith('ik_'))
    .sort();
  const concatenatedString =
    sortedKeys.reduce((acc, key) => {
      const value = requestParams[key];
      const valueToAppend = Array.isArray(value) ? value.sort().join(':') : value; // Handle arrays
      return acc + `${key}:${valueToAppend}:`;
    }, '') + secretKey;

  const hash = crypto.createHash('sha256').update(concatenatedString).digest();
  const calculatedSignature = Buffer.from(hash).toString('base64');

  if (!timingSafeCompare(calculatedSignature, ik_sign)) {
    console.log('Interkassa error - Signature verification failed');
    reply.code(200).send({ status: 'ok' });
    throw new Error('Execution interrupted due to signature verification failure');
  }
};

const headersSchema = {
  type: 'object',
};

const generateCallbackSchema = (requiredFields: string[]) => ({
  body: {
    type: 'object',
    properties: {
      ik_payment_method: { type: 'string' },
      ik_payment_currency: { type: 'string' },
      ik_cur: { type: 'string' },
      ik_co_id: { type: 'string' },
      ik_co_prs_id: { type: 'string' },
      ik_inv_st: { type: 'string' },
      ik_inv_crt: { type: 'string' },
      ik_inv_prc: { type: 'string' },
      ik_trn_id: { type: 'string' },
      ik_pm_no: { type: 'string' },
      ik_am: { type: 'number' },
      ik_co_rfn: { type: 'string' },
      ik_ps_price: { type: 'number' },
      ik_desc: { type: 'string' },
      ik_customer_last_name: { type: 'string' },
      ik_customer_first_name: { type: 'string' },
      ik_sign: { type: 'string' },
    },
  },
  headers: headersSchema,
});

export const InterkassaRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.register(import('@fastify/formbody'));

  const depositCallbackSchema = generateCallbackSchema([
    'ik_payment_method',
    'ik_payment_currency',
    'ik_cur',
    'ik_co_id',
    'ik_co_prs_id',
    'ik_inv_st',
    'ik_trn_id',
    'ik_pm_no',
    'ik_am',
    'ik_co_rfn',
    'ik_ps_price',
    'ik_sign',
  ]);

  const cashoutCallbackSchema = generateCallbackSchema([
    'ik_payment_method',
    'ik_payment_currency',
    'ik_cur',
    'ik_co_id',
    'ik_co_prs_id',
    'ik_inv_st',
    'ik_trn_id',
    'ik_pm_no',
    'ik_am',
    'ik_co_rfn',
    'ik_ps_price',
    'ik_sign',
  ]);

  app.post<{ Body: CallbackBody }>(
    '/callback',
    {
      schema: depositCallbackSchema,
    },
    async (request: FastifyRequest<{ Body: CallbackBody }>, reply: FastifyReply) => {
      const callbackBody = request.body; // Access the parsed form data
      const response = await (app.interkassa as InterkassaComponent).callBackHandler(
        callbackBody as CallbackBody,
      );
      reply.code(200).send(response);
    },
  );

  app.post(
    '/cashout-callback',
    {
      schema: cashoutCallbackSchema,
    },
    async (request: FastifyRequest<{ Body: CashOutCallbackBody }>, reply: FastifyReply) => {
      const cashoutCallbackBody = request.body; // Access the parsed form data
      const response = await (app.interkassa as InterkassaComponent).cashoutCallBackHandler(
        cashoutCallbackBody as CashOutCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
