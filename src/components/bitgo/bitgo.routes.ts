import { AppServer } from '@bsgg/app.types';
import { TransactionCallbackBody } from '@bsgg/components/bitgo/bitgo.types';
import {
  FastifyPluginAsync,
  FastifyPluginOptions,
  FastifyRequest,
  FastifySchema,
  RequestGenericInterface,
} from 'fastify';

import { BitgoComponent } from './bitgo.component';

interface CallbackBody {
  message: TransactionCallbackBody;
}

interface CallbackRequest extends RequestGenericInterface {
  Body: CallbackBody;
}

const schema: FastifySchema = {
  body: {
    type: 'object',
    properties: {
      message: {
        type: 'object',
        properties: {
          tx_id: { type: 'string' },
          type: { type: 'string' },
          from_address: { type: 'string' },
          to_address: { type: 'string' },
          token: { type: 'string' },
          amount: { type: 'number' },
          status: { type: 'string' },
          block_num: { type: 'number' },
          gasUsed: { type: 'string' },
          gas_fee: { type: 'number' },
          retries: { type: 'number' },
          request_id: { type: ['string', 'null'] },
          confirmed_at_block: { type: 'number' },
          required_confirmation: { type: 'number' },
          block_timestamp: { type: 'number' },
        },
        required: ['tx_id', 'type', 'from_address', 'to_address', 'token', 'amount', 'status'],
      },
    },
    required: ['message'],
  },
};

export const BitgoRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post<CallbackRequest>(
    '/callback',
    {
      schema: schema,
    },
    async (request: FastifyRequest<CallbackRequest>, reply) => {
      const response = await (app.bitgo as BitgoComponent).callBackHandler(request.body.message);
      reply.code(200).send(response);
    },
  );
};
