import { AppServer } from '@bsgg/app.types';
import { SoftswissError, SoftswissRequest, SoftswissResponse } from '@bsgg/components/adapter';
import { FastifyPluginAsync } from 'fastify';

import { schema } from './adapter.schema';

export const AdapterRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post(
    '/softswiss/play',
    {
      preHandler: [
        // (app.adapter as AdapterComponent).authMiddleware,
        // (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.softswiss.play,
      config: { rawBody: true },
    },
    async (request, reply) => {
      console.log(request.body);
      console.log(request.rawBody);
      console.log(request.rawBody?.toString('utf-8'));
      console.log(request.headers);
      if (!app.adapter) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      const body = request.body as SoftswissRequest;
      console.log('/softswiss/play', JSON.stringify(body, null, 2));
      const response = await app.adapter.processPlay(body);
      // handle error
      if ((response as SoftswissError).status) {
        const error = response as SoftswissError;
        reply.code(error.status).send(error.body);
        return;
      }
      // response normally
      reply.code(200).send(response as SoftswissResponse);
    },
  );

  app.post(
    '/softswiss/rollback',
    {
      preHandler: [
        // (app.adapter as AdapterComponent).authMiddleware,
        // (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.softswiss.play,
    },
    async (request, reply) => {
      console.log(request.body);
      if (!app.adapter) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      const body = request.body as SoftswissRequest;
      console.log('/softswiss/play', JSON.stringify(body, null, 2));
      const response = await app.adapter.processPlay(body);
      // handle error
      if ((response as SoftswissError).status) {
        const error = response as SoftswissError;
        reply.code(error.status).send(error.body);
        return;
      }
      // response normally
      reply.code(200).send(response as SoftswissResponse);
    },
  );
};
