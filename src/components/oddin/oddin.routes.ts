import { AppServer } from '@bsgg/app.types';
import {
  FastifyPluginAsync,
  FastifyPluginOptions,
  FastifyRequest,
  FastifySchema,
  RequestGenericInterface,
} from 'fastify';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';

interface CallbackBody {
  token: string;
}

interface CallbackRequest extends RequestGenericInterface {
  Body: CallbackBody;
}

const userDetailsSchema: FastifySchema = {
  body: {
    type: 'object',
    properties: {
      token: {
        type: 'string',
      },
    },
    required: ['token'],
  },
};

export const OddinRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post<CallbackRequest>(
    '/userDetails',
    {
      schema: userDetailsSchema,
    },
    async (request: FastifyRequest<CallbackRequest>, reply) => {
      const response = await (app.oddin as OddinComponent).getUserDetails(request.body.token);
      reply.code(200).send(response);
    },
  );
};
