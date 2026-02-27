import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync } from 'fastify';
import { MandatoComponent } from '@bsgg/components/mandato/mandato.component';
import { CallbackBody } from '@bsgg/components/mandato/mandato.types';

const schema = {
  depositCallback: {
    querystring: {
      type: 'object',
      properties: {
        // Core transaction details
        status: { type: 'string' },
        merchant_order: { type: 'string' },
        client_orderid: { type: 'string' },
        orderid: { type: 'string' },
        type: { type: 'string' },
        amount: { type: 'string' },
        currency: { type: 'string' },
        descriptor: { type: 'string' },

        // Error details
        error_code: { type: 'string' },
        error_message: { type: 'string' },

        // Customer details
        name: { type: 'string' },
        email: { type: 'string' },
        country: { type: 'string' },
        state: { type: 'string' },
        city: { type: 'string' },
        zip_code: { type: 'string' },
        address1: { type: 'string' },
        phone: { type: 'string' },

        // Card details
        'last-four-digits': { type: 'string' },
        bin: { type: 'string' },
        'card-type': { type: 'string' },
        'card-exp-month': { type: 'string' },
        'card-exp-year': { type: 'string' },
        'bank-name': { type: 'string' },
        'card-hash-id': { type: 'string' },
        'card-country-alpha-three-code': { type: 'string' },

        // Transaction details
        'approval-code': { type: 'string' },
        'processor-rrn': { type: 'string' },
        'processor-tx-id': { type: 'string' },
        'serial-number': { type: 'string' },
        'transaction-date': { type: 'string' },

        // Additional data
        merchantdata: { type: 'string' },
        'initial-amount': { type: 'string' },

        // Security
        control: { type: 'string' },
      },
      required: ['status', 'merchant_order', 'orderid', 'control'],
    },
  },
};

export const MandatoRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.get(
    '/callback',
    {
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.mandato as MandatoComponent).callBackHandler(
        request.query as CallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
