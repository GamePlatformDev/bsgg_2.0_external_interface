const headersSchema = {
  type: 'object',
  properties: {
    'X-API-KEY': { type: 'string' },
  },
};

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
          message: { type: 'string', default: 'Bad Request' },
        },
      },
    },
    required: ['id', 'success', 'error'],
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
          message: { type: 'string', default: 'Unauthorized' },
        },
      },
    },
    required: ['id', 'success', 'error'],
  },
};

export const schema = {
  softswiss: {
    play: {
      body: {
        type: 'object',
        properties: {
          user_id: {type: 'string'},
          currency: {type: 'string'},
          game: {type: 'string'},
          game_id: {type: 'string'}, // round id
          finished: {type: 'boolean'},
          actions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                action: {type: 'string'},
                amount: {type: 'number'},
                action_id: {type: 'string'},
                jackpot_contribution: {type: 'number'},
                jackpot_win: {type: 'number'},
              }
            }
          }
        },
        required: [],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            game_id: {type: 'string'},
            balance: {type: 'number'},
              transactions: {
                  type: 'array',
                  items: {
                      type: 'object',
                      properties: {
                          action_id: {type: 'string'},
                          tx_id: {type: 'string'},
                          processed_at: {type: 'string'},
                          bonus_amount: {type: 'number'},
                      }
                  }
              }
          },
          required: [],
        },
        // ...commonErrorResponseSchema,
      },
      // headers: headersSchema,
    },
  },
  original: {
    balance: {
      body: {
        type: 'object',
        properties: {
          playerId: { type: 'string' },
          casinogameId: { type: 'string' },
          currency: { type: 'string' },
          bonusTypeId: { type: 'string' },
        },
        required: ['playerId', 'currency'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            currency: { type: 'string' },
            balance: { type: 'number' },
          },
          required: ['currency', 'balance'],
        },
        ...commonErrorResponseSchema,
      },
      headers: headersSchema,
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
          description: { type: 'string' },
        },
        required: ['id', 'userId', 'transferId', 'amount', 'type'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'number' },
            balance: { type: 'number' },
            transferId: { type: 'string' },
            transactionId: { type: 'string' },
          },
          required: ['id', 'userId', 'balance', 'transferId', 'transactionId'],
        },
        ...commonErrorResponseSchema,
      },
      headers: headersSchema,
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
          description: { type: 'string' },
        },
        required: ['id', 'userId', 'transferId', 'amount', 'type'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'number' },
            balance: { type: 'number' },
            transferId: { type: 'string' },
            transactionId: { type: 'string' },
          },
          required: ['id', 'userId', 'balance', 'transferId', 'transactionId'],
        },
        ...commonErrorResponseSchema,
      },
      headers: headersSchema,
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
                originalTransferId: { type: 'string' },
                type: {
                  type: 'string',
                  enum: [
                    'refund',
                    'casinoWin',
                    'casinoBet',
                    'casinoWinRollback',
                    'casinoBetRollback',
                  ],
                },
                action: { type: 'string', enum: ['credit', 'debit'] },
              },
              // required: ['transferId', 'amount', 'type', 'action'],
            },
          },
        },
        // required: ['id', 'userId', 'transfers'],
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
                  transactionId: { type: 'string' },
                },
                required: ['transferId', 'transactionId'],
              },
            },
          },
          // required: ['id', 'userId', 'balance', 'transfers'],
        },
        ...commonErrorResponseSchema,
      },
      headers: headersSchema,
    },
    rollback: {
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'number' },
          transferId: { type: 'string' },
          originalTransferId: { type: 'string' },
          type: { type: 'string', enum: ['casinoWinRollback', 'casinoBetRollback'] },
        },
        required: ['id', 'userId', 'transferId', 'originalTransferId', 'type'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'number' },
            balance: { type: 'number' },
            transferId: { type: 'string' },
            transactionId: { type: 'string' },
          },
          required: ['id', 'userId', 'balance', 'transferId', 'transactionId'],
        },
        ...commonErrorResponseSchema,
      },
      headers: headersSchema,
    },
  },
};
