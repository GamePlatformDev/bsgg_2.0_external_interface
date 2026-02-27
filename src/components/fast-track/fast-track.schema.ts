import { FastifySchema } from 'fastify';

export const userDetailsSchema: FastifySchema = {
  params: {
    type: 'object',
    properties: {
      userid: { type: 'string' },
    },
    required: ['userid'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        address: { type: 'string' },
        affiliate_reference: { type: 'string' },
        birth_date: { type: 'string', format: 'date' },
        city: { type: 'string' },
        country: { type: 'string', minLength: 2, maxLength: 2 },
        currency: { type: 'string' },
        deleted_at: { type: 'string', format: 'date-time' },
        email: { type: 'string', format: 'email' },
        first_name: { type: 'string' },
        is_blocked: { type: 'boolean' },
        is_excluded: { type: 'boolean' },
        language: { type: 'string' },
        last_name: { type: 'string' },
        mobile: { type: 'string' },
        mobile_prefix: { type: 'string' },
        origin: { type: 'string' },
        postal_code: { type: 'string' },
        registration_code: { type: 'string' },
        registration_date: { type: 'string', format: 'date-time' },
        roles: {
          type: 'array',
          items: { type: 'string' },
        },
        sex: { type: 'string' },
        title: { type: 'string' },
        user_id: { type: 'string' },
        username: { type: 'string' },
        verified_at: { type: 'string', format: 'date-time' },
        market: { type: 'string' },
        segmentation: {
          type: 'object',
          properties: {
            vip_level: { type: 'number' },
            rank_name: { type: 'string' },
            xp: { type: 'number' },
            phone_verification: { type: 'boolean' },
          },
          additionalProperties: false,
        },
      },
      required: [
        'address',
        'birth_date',
        'city',
        'country',
        'currency',
        'email',
        'first_name',
        'is_blocked',
        'is_excluded',
        'language',
        'last_name',
        'mobile',
        'mobile_prefix',
        'origin',
        'postal_code',
        'registration_code',
        'registration_date',
        'roles',
        'sex',
        'title',
        'user_id',
        'username',
      ],
    },
    404: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
    500: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
  },
  // Disable caching
  headers: {
    type: 'object',
    properties: {
      'Cache-Control': { type: 'string' },
    },
  },
};

export const updateConsentsSchema = {
  params: {
    type: 'object',
    properties: {
      userid: { type: 'string' },
    },
    required: ['userid'],
  },
  body: {
    type: 'object',
    properties: {
      consents: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            opted_in: { type: 'boolean' },
            type: { type: 'string', enum: ['email', 'sms'] },
          },
          required: ['opted_in', 'type'],
        },
      },
    },
    required: ['consents'],
  },
};

export const userConsentsSchema = {
  params: {
    type: 'object',
    properties: {
      userid: { type: 'string' },
    },
    required: ['userid'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        consents: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              opted_in: { type: 'boolean' },
              type: {
                type: 'string',
                enum: [
                  'email',
                  'sms',
                  'telephone',
                  'postMail',
                  'siteNotification',
                  'pushNotification',
                ],
              },
            },
            required: ['opted_in', 'type'],
          },
        },
      },
    },
  },
};

export const userBlocksSchema = {
  params: {
    type: 'object',
    properties: {
      userid: { type: 'string' },
    },
    required: ['userid'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        blocks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              active: { type: 'boolean' },
              type: { type: 'string', enum: ['Blocked', 'Excluded'] },
              note: { type: 'string' },
            },
            required: ['active', 'type', 'note'],
          },
        },
      },
    },
  },
};

export const reconciliationSchema: FastifySchema = {
  body: {
    type: 'object',
    properties: {
      field: {
        type: 'string',
        enum: [
          'blocked',
          'excluded',
          'consent_email',
          'consent_sms',
          'consent_telephone',
          'consent_post_mail',
          'consent_site_notification',
          'consent_push_notification',
        ],
      },
    },
    required: ['field'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        users: {
          type: 'array',
          items: { type: 'string' },
        },
        timestamp: { type: 'string', format: 'date-time' },
        error: { type: 'string' },
      },
      required: ['users', 'timestamp'],
    },
    501: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
    },
  },
};

export const bonusCreditSchema: FastifySchema = {
  body: {
    type: 'object',
    properties: {
      user_id: { type: 'string' },
      bonus_code: { type: 'string' },
    },
    required: ['user_id', 'bonus_code'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
      },
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
    500: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
  },
};

export const bonusCreditFundsSchema: FastifySchema = {
  body: {
    type: 'object',
    properties: {
      user_id: { type: 'string' },
      bonus_code: { type: 'string' },
      amount: { type: 'number' },
      currency: { type: 'string' },
    },
    required: ['user_id', 'bonus_code', 'amount', 'currency'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
      },
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
    500: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
  },
};

export const bonusListSchema: FastifySchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        Data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              value: { type: 'string' },
            },
            required: ['text', 'value'],
          },
        },
        Success: { type: 'boolean' },
        Errors: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['Data', 'Success', 'Errors'],
    },
  },
};
