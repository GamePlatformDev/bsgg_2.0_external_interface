import { AppServer } from '@bsgg/app.types';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import {
  PAYKASSMA_PRIVATE_KEY,
  PAYKASSMA_PUBLIC_KEY,
} from '@bsgg/components/paykassma/paykassma.constants';
import { PostbackBody } from '@bsgg/components/paykassma/paykassma.types';
import crypto from 'crypto';
import { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';

// Constant time comparison to prevent timing attacks
const timingSafeCompare = (a: string, b: string): boolean => {
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
};

const authMiddleware = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
  const requestBody = JSON.parse(request.rawBody as string) as PostbackBody;

  // Preprocess the additional_data field in the request.
  // Iterate over the additional_data array, if it exists.
  // if (Array.isArray(requestBody.additional_data)) {
  //   // Map each item in the array to a new object.
  //   requestBody.additional_data = requestBody.additional_data.map((dataItem) => {
  //     // If exchanger_identifier is an empty string, replace it with null.
  //     if (dataItem.exchanger_identifier === '') {
  //       return { ...dataItem, exchanger_identifier: null };
  //     }
  //     // If exchanger_identifier is not empty, leave the item unchanged.
  //     return dataItem;
  //   });
  // }
  console.log('Paykassma PostbackBody headers- ', request.headers);
  console.log('Paykassma PostbackBody body - ', requestBody);
  const { signature: receivedSignature, access_key, additional_data } = requestBody;

  // Check if keys match before proceeding
  if (!timingSafeCompare(access_key, PAYKASSMA_PUBLIC_KEY)) {
    console.log('Paykassma error - Not authorized');
    reply.code(200).send({ status: 'ok' });
    return;
  }

  // Prepare the data for hashing
  const additionalDataJson = JSON.stringify(additional_data, undefined, 0);
  const md5Hash = crypto.createHash('md5').update(additionalDataJson).digest('hex');
  const stringToHash = access_key + PAYKASSMA_PRIVATE_KEY + md5Hash;

  // Generate the signature
  const calculatedSignature = crypto.createHash('sha1').update(stringToHash).digest('hex');

  console.log(calculatedSignature);
  console.log(receivedSignature);
  console.log(timingSafeCompare(calculatedSignature, receivedSignature));
  // Compare the signatures in a timing-safe manner
  if (!timingSafeCompare(calculatedSignature, receivedSignature)) {
    console.log('Paykassma error - Signature verification failed');
    reply.code(200).send({ status: 'ok' });
    return;
  }
  reply.code(200).send({ status: 'ok' });
  return;
};

const schema = {
  body: {
    type: 'object',
    properties: {
      wallet_type: { type: 'string' },
      amount: { type: 'number' },
      currency_code: { type: 'string' },
      label: { type: 'string' },
      converted_amount: {
        type: 'object',
        additionalProperties: { type: 'number' },
      },
      direction: { type: 'string', enum: ['ingoing', 'outgoing'] },
      created_datetime: { type: ['string', 'null'] },
      access_key: { type: 'string' },
      additional_data: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            activated_datetime: { type: ['string', 'null'] },
            exchanger_identifier: { type: ['string', 'null'] },
            comment: { type: 'string' },
            amount: { type: 'string' }, // Number as string based on given example
            currency_code: { type: 'string' },
            wallet_type: { type: 'string' },
            stockpiling_id: { type: ['integer', 'null'] },
            transaction_id: { type: 'string' },
            transaction_type: { type: ['integer', 'null'] },
            plugin_custom_order_id: { type: 'string' },
            withdrawal_id: { type: ['string', 'null'] },
            withdrawal_status: { type: ['integer', 'null'] },
            account_number: { type: 'string' },
            account_name: { type: 'string' },
            account_email: { type: 'string' },
            bank_details: {
              type: 'object',
              properties: {
                bank_code: { type: ['string', 'null'] },
                branch_code: { type: ['string', 'null'] },
              },
            },
          },
        },
      },
    },
    required: ['wallet_type', 'amount', 'currency_code', 'direction', 'access_key'],
  },
};

export const PaykassmaRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post('/postback', { preHandler: authMiddleware, schema: schema }, async (request, reply) => {
    await (app.payKassma as PaykassmaComponent).callBackHandler(request.body as PostbackBody);
    reply.code(200).send({ status: 'ok' });
  });
};
