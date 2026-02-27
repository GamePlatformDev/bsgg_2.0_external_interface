const errorSchema = {
  type: 'object',
  properties: {
    code: { type: 'number' },
    message: { type: 'string' },
    description: { type: 'string' },
    balance: { type: 'number' },
  },
};

export const schema = {
  softswiss: {
    play: {
      body: {
        type: 'object',
        properties: {
          user_id: { type: 'string' },
          currency: { type: 'string' },
          game: { type: 'string' },
          game_id: { type: 'string' }, // round id
          finished: { type: 'boolean' },
          actions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                action: { type: 'string' },
                amount: { type: 'number' },
                action_id: { type: 'string' },
                jackpot_contribution: { type: 'number' },
                jackpot_win: { type: 'number' },
              },
            },
          },
        },
        required: [],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            game_id: { type: 'string' },
            balance: { type: 'number' },
            transactions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  action_id: { type: 'string' },
                  tx_id: { type: 'string' },
                  processed_at: { type: 'string' },
                  bonus_amount: { type: 'number' },
                },
              },
            },
          },
          required: [],
        },
        400: errorSchema,
        401: errorSchema,
        403: errorSchema,
        412: errorSchema,
        500: errorSchema,
        503: errorSchema,
      },
    },
    freespins: {
      request: {
        body: {
          type: 'object',
          properties: {
            issue_id: { type: 'string' },
            status: {
              type: 'string',
              enum: ['active', 'expired', 'played'],
            },
            total_amount: { type: 'integer' },
          },
          required: ['issue_id', 'status'],
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            balance: { type: 'integer' },
          },
          required: ['balance'],
        },
      },
    },
  },
};
