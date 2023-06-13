import { AppServer } from '@bsgg/app.types';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { TransactionCallbackBody } from '@bsgg/components/savvix-pay/savvix-pay.types';
// import config from '@bsgg/config';
// import crypto from 'crypto';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

// const secretKey = config.get('savvixPay.secretKey');

// const authMiddleware = async (request, reply, next) => {
//   const signature = request.headers['signature'];
//   const payload = JSON.stringify(request.body);
//
//   if (!signature) {
//     reply.code(403);
//     throw new Error('Not authorized');
//   }
//
//   // Generate HMAC SHA256 hash of the payload with the secretKey
//   const hmac = crypto.createHmac('sha256', secretKey);
//   hmac.update(payload);
//   const generatedSignature = hmac.digest('hex');
//
//   // Compare the generated signature with the signature from request headers
//   if (generatedSignature !== signature) {
//     reply.code(403);
//     throw new Error('Signature verification failed');
//   }
//
//   next();
// };
//
// const headersSchema = {
//   type: 'object',
//   properties: {
//     'content-type': { type: 'string' },
//     'user-agent': { type: 'string' },
//     signature: { type: 'string' },
//   },
//   required: ['content-type', 'user-agent', 'signature'],
// };

const schema = {
  callback: {
    body: {
      type: 'object',
      properties: {
        tx_id: { type: 'string' },
        type: { type: 'string' },
        from_address: { type: 'string' },
        to_address: { type: 'string' },
        token: { type: 'string' },
        amount: { type: 'string' },
        status: { type: 'string' },
        block_num: { type: 'number' },
        gasUsed: { type: 'string' },
        gas_fee: { type: 'string' },
        retries: { type: 'number' },
        request_id: { type: 'string' },
        confirmed_at_block: { type: 'number' },
        required_confirmation: { type: 'number' },
        block_timestamp: { type: 'number' },
      },
      required: [
        'tx_id',
        'type',
        'from_address',
        'to_address',
        'token',
        'amount',
        'status',
        'block_num',
        'gasUsed',
        'gas_fee',
        'retries',
        'request_id',
        'confirmed_at_block',
        'required_confirmation',
        'block_timestamp',
      ],
    },
    // headers: headersSchema,
  },
};

export const SavvixPayRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      // preHandler: authMiddleware,
      schema: schema.callback,
    },
    async (request, reply) => {
      const response = await (app.savvixPay as SavvixPayComponent).callBackHandler(
        request.body as TransactionCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
