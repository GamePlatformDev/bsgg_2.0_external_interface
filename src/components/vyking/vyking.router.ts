import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';
import config from '../../config/env';
import { CreditUserInput, CreditUserResponse, DebitUserInput, DebitUserResponse, GetUserBalanceInput, GetUserBalanceResponse, ProcessTransactionsInput, ProcessTransactionsResponse } from '../betswap/betswap.types';

const authMiddleware = async (request, reply, next) => {
  const apiKey = request.headers['x-api-key'];
  if (!apiKey) {
    reply.code(403);
    throw new Error('Not authorized');
  }
  if (apiKey !== config.get('api_key_for_viking')) {
    reply.code(403);
    throw new Error('Key is invalid or expired');
  }
  next();
};

const headersSchema = {
  type: 'object',
  properties: {
    'X-API-KEY': { type: 'string' }
  },
  required: ['X-API-KEY']
}

const schema = {
  user: {
    balance: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            balance: { type: 'number' },
            timestamp: { type: 'number' }
          },
          required: ['id', 'userId', 'balance', 'timestamp']
        }
      },
      headers: headersSchema
    },
    debit: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          transferId: { type: 'string' },
          amount: { type: 'number' },
          type: { type: 'string', enum: ['casinoBet'] },
          description: { type: 'string' }
        },
        required: ['id', 'userId', 'transferId', 'amount', 'type']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            balance: { type: 'number' },
            transferId: { type: 'string' },
            transactionId: { type: 'string' }
          },
          required: ['id', 'userId', 'balance', 'transferId', 'transactionId']
        }
      },
      headers: headersSchema
    },
    credit: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          transferId: { type: 'string' },
          amount: { type: 'number' },
          type: { type: 'string', enum: ['casinoWin', 'refund'] },
          description: { type: 'string' }
        },
        required: ['id', 'userId', 'transferId', 'amount', 'type']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            balance: { type: 'number' },
            transferId: { type: 'string' },
            transactionId: { type: 'string' }
          },
          required: ['id', 'userId', 'balance', 'transferId', 'transactionId']
        }
      },
      headers: headersSchema
    },
    processTransactions: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          transactions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                transferId: { type: 'string' },
                amount: { type: 'number' },
                type: { type: 'string', enum: ['casinoWin', 'refund', 'casinoBet'] },
                description: { type: 'string' }
              },
              required: ['transferId', 'amount', 'type']
            }
          }
        },
        required: ['id', 'userId', 'transactions']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            balance: { type: 'number' },
            transactions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  transferId: { type: 'string' },
                  transactionId: { type: 'string' }
                },
                required: ['transferId', 'transactionId']
              }
            }
          },
          required: ['id', 'userId', 'balance', 'transactions']
        }
      },
      headers: headersSchema
    }
  }
}

export const VykingRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post('/user/balance', {
    preHandler: authMiddleware,
    schema: schema.user.balance
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).getUserBalance(request.body as GetUserBalanceInput);
    reply.code(200).send(response as GetUserBalanceResponse);
  });
  app.post('/user/debit', {
    preHandler: authMiddleware,
    schema: schema.user.debit
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).debitUser(request.body as DebitUserInput);
    reply.code(200).send(response as DebitUserResponse);
  });
  app.post('/user/credit', {
    preHandler: authMiddleware,
    schema: schema.user.credit
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).creditUser(request.body as CreditUserInput);
    reply.code(200).send(response as CreditUserResponse);
  });
  app.post('/user/processTransactions', {
    preHandler: authMiddleware,
    schema: schema.user.processTransactions
  }, async (request, reply) => {
    const response = await (app.betswap as BetswapComponent).processTransactions(request.body as ProcessTransactionsInput);
    reply.code(200).send(response as ProcessTransactionsResponse);
  });
};
