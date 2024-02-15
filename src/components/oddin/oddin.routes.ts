import { AppServer } from '@bsgg/app.types';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import { OddinCreditOperation, OddinDebitOperation } from '@bsgg/components/oddin/oddin.types';
import { OddinError } from '@bsgg/components/oddin/oddin.utils';
import {
  FastifyPluginAsync,
  FastifyReply,
  FastifyRequest,
  FastifySchema,
  HookHandlerDoneFunction,
  RequestGenericInterface,
} from 'fastify';

interface UserDetailsBody {
  token: string;
}

interface UserDetailsRequest extends RequestGenericInterface {
  Body: UserDetailsBody;
}

interface DebitUserRequest extends RequestGenericInterface {
  Body: OddinDebitOperation;
}

interface CreditUserRequest extends RequestGenericInterface {
  Body: OddinCreditOperation;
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

const debitUserSchema: FastifySchema = {
  body: {
    type: 'object',
    properties: {
      token: { type: 'string' },
      userId: { type: 'string' },
      currency: { type: 'string' },
      amount: {
        type: 'object',
        properties: {
          amount: { type: 'number' },
          tax: { type: 'number' },
          totalAmount: { type: 'number' },
        },
      },
      description: { type: 'string' },
      transactionId: { type: 'string' },
      ticketId: { type: 'string' },
      transactionType: { type: 'number' },
      creditOperatorTransactionId: { type: 'string' },
      creditTransactionId: { type: 'string' },
      ticket: {
        type: 'object',
        properties: {
          stake: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              tax: { type: 'number' },
              totalAmount: { type: 'number' },
            },
          },
          wonAmount: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              tax: { type: 'number' },
              totalAmount: { type: 'number' },
            },
          },
          possibleWinAmount: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              tax: { type: 'number' },
              totalAmount: { type: 'number' },
            },
          },
          status: { type: 'string' },
        },
      },
    },
  },
};

const creditUserSchema: FastifySchema = {
  body: {
    type: 'object',
    properties: {
      token: { type: 'string' },
      userId: { type: 'string' },
      currency: { type: 'string' },
      amount: {
        type: 'object',
        properties: {
          amount: { type: 'number' },
          tax: { type: 'number' },
          totalAmount: { type: 'number' },
        },
      },
      description: { type: 'string' },
      transactionId: { type: 'string' },
      ticketId: { type: 'string' },
      transactionType: { type: 'number' },
      debitOperatorTransactionId: { type: 'string' },
      debitTransactionId: { type: 'string' },
      ticket: {
        type: 'object',
        properties: {
          stake: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              tax: { type: 'number' },
              totalAmount: { type: 'number' },
            },
          },
          wonAmount: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              tax: { type: 'number' },
              totalAmount: { type: 'number' },
            },
          },
          possibleWinAmount: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              tax: { type: 'number' },
              totalAmount: { type: 'number' },
            },
          },
          status: { type: 'string' },
        },
      },
    },
  },
};

function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply,
  done: HookHandlerDoneFunction,
) {
  const { oddin } = request.server as AppServer;
  if (!oddin) return done();
  const apiKey = request.headers['x-api-key'] as string;
  const { ip } = request;
  const isAuthorized = oddin.authorizeOddinRequest({ ip, apiKey });
  if (!isAuthorized) {
    reply.code(403).send({ code: 403, message: 'Forbidden' });
    return;
  }
  done();
}

export const OddinRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post<UserDetailsRequest>(
    '/userDetails',
    {
      schema: userDetailsSchema,
      preHandler: [authMiddleware],
    },
    async (request: FastifyRequest<UserDetailsRequest>, reply) => {
      const response = await (app.oddin as OddinComponent)
        .getBetswapUser(request.body.token)
        .catch((err: OddinError) => ({
          errorCode: err.code,
          errorMessage: err.message,
        }));
      reply.code(200).send(response);
    },
  );

  app.post<DebitUserRequest>(
    '/debitUser',
    {
      schema: debitUserSchema,
      preHandler: [authMiddleware],
    },
    async (request: FastifyRequest<DebitUserRequest>, reply) => {
      const response = await (app.oddin as OddinComponent).debitUser(request.body);
      reply.code(200).send(response);
    },
  );
  app.post<CreditUserRequest>(
    '/creditUser',
    {
      schema: creditUserSchema,
      preHandler: [authMiddleware],
    },
    async (request: FastifyRequest<CreditUserRequest>, reply) => {
      const response = await (app.oddin as OddinComponent).creditUser(request.body);
      reply.code(200).send(response);
    },
  );
};
