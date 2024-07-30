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
    player: {
      body: {
        type: 'object',
        properties: {
          access_token: { type: 'string' },
          hashkey: { type: 'string' },
          type: { type: 'string' },
          datesent: { type: 'string' },
          clientid: { type: 'number' },
          playerdetailsrequest: {
            type: 'object',
            properties: {
              player_username: { type: 'string' },
              client_player_id: { type: 'string' },
              token: { type: 'string' },
              gamelaunch: { type: 'boolean' },
              refreshtoken: { type: 'boolean' },
            },
            required: [
              'player_username',
              'client_player_id',
              'token',
              'gamelaunch',
              'refreshtoken',
            ],
          },
        },
        required: [
          'access_token',
          'hashkey',
          'type',
          'datesent',
          'clientid',
          'playerdetailsrequest',
        ],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            playerdetailsresponse: {
              type: 'object',
              properties: {
                status: {
                  type: 'object',
                  properties: {
                    code: { type: 'number' },
                    status: { type: 'string' },
                    message: { type: 'string' },
                  },
                  required: ['code', 'status', 'message'],
                },
                accountid: { type: 'string' },
                accountname: { type: 'string' },
                username: { type: 'string' },
                email: { type: 'string' },
                balance: { type: 'number' },
                currencycode: { type: 'string' },
                country_code: { type: 'string' },
                firstname: { type: 'string' },
                lastname: { type: 'string' },
                gender: { type: 'string' },
                refreshtoken: { type: 'string' },
              },
              required: [
                'status',
                'accountid',
                'accountname',
                'username',
                'email',
                'balance',
                'currencycode',
                'country_code',
                'firstname',
                'lastname',
                'gender',
                'refreshtoken',
              ],
            },
          },
        },
        400: errorSchema,
        401: errorSchema,
        403: errorSchema,
        412: errorSchema,
        500: errorSchema,
        503: errorSchema,
      },
    },
  },
};
