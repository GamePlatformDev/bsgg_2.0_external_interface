import { AppServer } from '@bsgg/app.types';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import {
  FastifyPluginAsync,
  FastifyPluginOptions,
  FastifyRequest,
  FastifySchema,
  RequestGenericInterface,
} from 'fastify';

interface UserDetailsBody {
  token: string;
}

interface TicketAmount {
  amount: number;
  tax: number;
  totalAmount: number;
}

interface Ticket {
  stake: TicketAmount;
  wonAmount: TicketAmount;
  possibleWinAmount: TicketAmount;
  status: string;
}

interface Amount {
  amount: number;
  tax: number;
  totalAmount: number;
}

interface DebitUserBody {
  token: string;
  userId: string;
  currency: string;
  amount: Amount;
  description: string;
  transactionId: string;
  ticketId: string;
  transactionType: number;
  creditOperatorTransactionId: string;
  creditTransactionId: string;
  ticket: Ticket;
}

interface CreditUserBody {
  token: string;
  userId: string;
  currency: string;
  amount: Amount;
  description: string;
  transactionId: string;
  debitOperatorTransactionId: string;
  debitTransactionId: string;
  ticketId: string;
  transactionType: number;
  ticket: Ticket;
}

interface UserDetailsRequest extends RequestGenericInterface {
  Body: UserDetailsBody;
}

interface DebitUserRequest extends RequestGenericInterface {
  Body: DebitUserBody;
}

interface CreditUserRequest extends RequestGenericInterface {
  Body: CreditUserBody;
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

export const OddinRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post<UserDetailsRequest>(
    '/userDetails',
    {
      schema: userDetailsSchema,
    },
    async (request: FastifyRequest<UserDetailsRequest>, reply) => {
      const response = await (app.oddin as OddinComponent).getUserDetails(request.body.token);
      reply.code(200).send(response);
    },
  );
  app.post<DebitUserRequest>(
    '/debitUser',
    {
      schema: debitUserSchema,
    },
    async (request: FastifyRequest<DebitUserRequest>, reply) => {
      const response = await (app.oddin as OddinComponent).debitUser(request.body.token);
      reply.code(200).send(response);
    },
  );
  app.post<CreditUserRequest>(
    '/creditUser',
    {
      schema: creditUserSchema,
    },
    async (request: FastifyRequest<CreditUserRequest>, reply) => {
      const response = await (app.oddin as OddinComponent).creditUser(request.body.token);
      reply.code(200).send(response);
    },
  );
};
