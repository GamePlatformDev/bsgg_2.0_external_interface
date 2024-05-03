import { AppServer } from '@bsgg/app.types';
import { CashOutCallbackBody } from '@bsgg/components/interkassa';
import { InterkassaComponent } from '@bsgg/components/interkassa/interkassa.component';
import { CallbackBody } from '@bsgg/components/interkassa/interkassa.types';
import config from '@bsgg/config';
import * as crypto from 'crypto';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

const secretKey = config.get('interkassa.apiKey');
const generateSignature = (params: Record<string, any>): string => {
  // Filter, sort, and format parameters with the "ik_" prefix, excluding ik_sign
  const sortedParams = Object.entries(params)
    .filter(([key]) => key.startsWith('ik_') && key !== 'ik_sign')
    .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
    .map(([key, value]) => (Array.isArray(value) ? value.sort().join(',') : `${key}=${value}`))
    .join(':');

  const concatenatedString = `${sortedParams}:${secretKey}`;
  const hash = crypto.createHash('sha256').update(concatenatedString).digest();
  return hash.toString('base64');
};

const authMiddleware = async (request, reply) => {
  const requestBody = request.body;
  const generatedSignature = generateSignature(requestBody);
  const isEqual = crypto.timingSafeEqual(
    Buffer.from(generatedSignature),
    Buffer.from(requestBody.ik_sign, 'base64'),
  );

  if (!isEqual) {
    reply.status(403).send({ error: 'Unauthorized' });
    return;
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
      ik_pm_no: { type: 'number' },
      ik_am: { type: 'number' },
      ik_co_rfn: { type: 'string' },
      ik_ps_price: { type: 'number' },
      ik_desc: { type: 'string' },
      ik_customer_last_name: { type: 'string' },
      ik_customer_first_name: { type: 'string' },
      ik_sign: { type: 'string' },
    },
    required: requiredFields,
  },
  headers: headersSchema,
});

export const InterkassaRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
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

  app.post(
    '/callback',
    {
      preHandler: authMiddleware,
      schema: depositCallbackSchema,
    },
    async (request, reply) => {
      const response = await (app.interkassa as InterkassaComponent).callBackHandler(
        request.body as CallbackBody,
      );
      reply.code(200).send(response);
    },
  );

  app.post(
    '/cashout-callback',
    {
      preHandler: authMiddleware,
      schema: cashoutCallbackSchema,
    },
    async (request, reply) => {
      const response = await (app.interkassa as InterkassaComponent).cashoutCallBackHandler(
        request.body as CashOutCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
