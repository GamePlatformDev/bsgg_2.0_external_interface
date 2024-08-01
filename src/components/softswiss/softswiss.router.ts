import { AppServer } from '@bsgg/app.types';
import {
  SoftswissError,
  SoftswissFreespinsRequest,
  SoftswissRequest,
  SoftswissResponse,
} from '@bsgg/components/softswiss';
import { FastifyPluginAsync, FastifyReply, FastifyRequest, HookHandlerDoneFunction } from 'fastify';

import { schema } from './softswiss.schema';

function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply,
  done: HookHandlerDoneFunction,
) {
  const { softswiss } = request.server as AppServer;
  const signHeader = request.headers['x-request-sign'];
  const signature = Array.isArray(signHeader) ? signHeader[0] : signHeader ?? '';
  const signatureValid = softswiss?.checkSignature(request.rawBody as Buffer, signature);
  if (!signatureValid) {
    reply.code(403).send({ code: 403, message: 'Forbidden', description: 'Invalid Signature1' });
    return;
  }
  done();
}

export const SoftswissRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post(
    '/play',
    {
      preHandler: [authMiddleware],
      schema: schema.softswiss.play,
      config: { rawBody: true },
    },
    async (request, reply) => {
      console.log(request.body);
      console.log(request.rawBody);
      console.log(request.rawBody?.toString('utf-8'));
      console.log(request.headers);
      if (!app.softswiss) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      const body = request.body as SoftswissRequest;
      console.log('/softswiss/play', JSON.stringify(body, null, 2));
      const response = await app.softswiss.processPlay(body);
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
    '/rollback',
    {
      preHandler: [
        // (app.adapter as AdapterComponent).authMiddleware,
        // (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.softswiss.play,
    },
    async (request, reply) => {
      console.log(request.body);
      if (!app.softswiss) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      const body = request.body as SoftswissRequest;
      console.log('/softswiss/play', JSON.stringify(body, null, 2));
      const response = await app.softswiss.processPlay(body);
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
    '/freespins',
    {
      preHandler: [
        // (app.adapter as AdapterComponent).authMiddleware,
        // (app.adapter as AdapterComponent).preRequestValidation,
      ],
      schema: schema.softswiss.freespins,
    },
    async (request, reply) => {
      console.log(request.body);
      if (!app.softswiss) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      const body = request.body as SoftswissFreespinsRequest;
      console.log('/softswiss/freespins', JSON.stringify(body, null, 2));
      const response = await app.softswiss.processFreespinsRequest(body);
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
