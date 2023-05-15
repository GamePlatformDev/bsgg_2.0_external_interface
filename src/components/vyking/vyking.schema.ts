const headersSchema = {
  type: 'object',
  properties: {
    'X-API-KEY': { type: 'string' }
  }
}

const commonErrorResponseSchema = {
  400: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      success: { type: 'boolean', default: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'number', default: 400 },
          message: { type: 'string', default: 'Bad Request' }
        }
      }
    },
    required: ['id', 'success', 'error']
  },
  401: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      success: { type: 'boolean', default: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'number', default: 401 },
          message: { type: 'string', default: 'Unauthorized' }
        }
      }
    },
    required: ['id', 'success', 'error']
  }
}

export const schema = {
  user: {
    balance: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'number' }
        },
        required: ['id', 'userId']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'number' },
            balance: { type: 'number' },
            timestamp: { type: 'number' }
          },
          required: ['id', 'userId', 'balance', 'timestamp']
        },
        ...commonErrorResponseSchema
      },
      headers: headersSchema
    },
    debit: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'number' },
          amount: { type: 'number' },
          transferId: { type: 'string' },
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
            userId: { type: 'number' },
            balance: { type: 'number' },
            transferId: { type: 'string' },
            transactionId: { type: 'string' }
          },
          required: ['id', 'userId', 'balance', 'transferId', 'transactionId']
        },
        ...commonErrorResponseSchema
      },
      headers: headersSchema
    },
    credit: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'number' },
          amount: { type: 'number' },
          transferId: { type: 'string' },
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
            userId: { type: 'number' },
            balance: { type: 'number' },
            transferId: { type: 'string' },
            transactionId: { type: 'string' }
          },
          required: ['id', 'userId', 'balance', 'transferId', 'transactionId']
        },
        ...commonErrorResponseSchema
      },
      headers: headersSchema
    },
    processTransactions: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'number' },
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
            userId: { type: 'number' },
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
        },
        ...commonErrorResponseSchema
      },
      headers: headersSchema
    }
  }
}
