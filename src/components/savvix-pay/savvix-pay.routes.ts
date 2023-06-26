import { AppServer } from '@bsgg/app.types';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { TransactionCallbackBody } from '@bsgg/components/savvix-pay/savvix-pay.types';
import {
  FastifyPluginAsync,
  FastifyPluginOptions,
  FastifyRequest,
  FastifySchema,
  RequestGenericInterface,
} from 'fastify';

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
    },
    required: ['message'],
  },
};

export const SavvixPayRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post<CallbackRequest>(
    '/callback',
    {
      schema: schema,
    },
    async (request: FastifyRequest<CallbackRequest>, reply) => {
      const response = await (app.savvixPay as SavvixPayComponent).callBackHandler(
        request.body.message,
      );
      reply.code(200).send(response);
    },
  );
};
