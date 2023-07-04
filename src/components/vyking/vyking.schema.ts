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
    transfer: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'number' },
          transfers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                transferId: { type: 'string' },
                amount: { type: 'number' },
                type: { type: 'string', enum: ['casinoWin', 'refund', 'casinoBet'] },
                action: { type: 'string', enum: ['credit', 'debit'] }
              },
              required: ['transferId', 'amount', 'type']
            }
          }
        },
        required: ['id', 'userId', 'transfers']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'number' },
            balance: { type: 'number' },
            transfers: {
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
          required: ['id', 'userId', 'balance', 'transfers']
        },
        ...commonErrorResponseSchema
      },
      headers: headersSchema
    },
    rollback: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'number' },
          transferId: { type: 'string' },
          originalTransferId: { type: 'string' }, 
          type: { type: 'string', enum: ['rollback'] }
        },
        required: ['id', 'userId', 'transferId', 'origionaltransferId', 'type']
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
    }
  }
}
