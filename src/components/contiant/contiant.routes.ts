import { AppServer } from '@bsgg/app.types';
import { ContiantComponent } from '@bsgg/components/contiant/contiant.component';
import { CallbackBody } from '@bsgg/components/contiant/contiant.types';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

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
        Result: { type: 'string' },
        CurrentStatus: { type: 'string' },
        PaymentID: { type: 'string' },
        'Reference Number': { type: 'string' },
        Amount: { type: 'string' },
        Currency: { type: 'string' },
        Signature: { type: 'string' },
      },
      required: ['Result', 'Signature'],
    },
    headers: headersSchema,
  },
};

export const ContiantRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.contiant as ContiantComponent).callBackHandler(
        request.body as CallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
