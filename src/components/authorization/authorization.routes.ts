import { AppServer } from '@bsgg/app.types';
import AuthorizationComponent from '@bsgg/components/authorization/authorization.component';
import {
  CustodialRegistrationInput,
  PartnerDetails,
} from '@bsgg/components/authorization/authorization.types';
import { FastifyPluginAsync } from 'fastify';

const registrationSchema = {
  type: 'object',
  properties: {
    email: { type: ['string', 'null'] },
    phone: { type: ['string', 'null'] },
    password: { type: ['string', 'null'] },
    userName: { type: ['string', 'null'] },
    voucherCode: { type: ['string', 'null'] },
    activationCode: { type: ['string', 'null'] },
    affiliateSlug: { type: ['string', 'null'] },
    swapAffiliateStag: { type: ['string', 'null'] },
  },
  required: [],
};

const activationSchema = {
  type: 'object',
  properties: {
    code: { type: ['string'] },
  },
  required: ['code'],
};

const partnerDetailsSchema = {
  type: 'object',
  properties: {
    company_name: { type: 'string' },
    email: { type: 'string' },
    full_name: { type: 'string' },
    password: { type: 'string' },
    password_confirmation: { type: 'string' },
    terms_accepted: { type: 'boolean' },
    skype: { type: ['string', 'null'] },
    traffic_sources: { type: ['string', 'null'] },
    referral_source: { type: ['string', 'null'] },
    stack: { type: ['string', 'null'] }, // Optional field for stack
  },
  required: [
    'company_name',
    'email',
    'full_name',
    'password',
    'password_confirmation',
    'terms_accepted',
  ],
};

function parseErrorMessage(fullErrorMessage: string): string {
  const regex = /Rpc Error \w+: (.+)/;
  const match = regex.exec(fullErrorMessage);
  return match && match[1] ? match[1] : 'An unexpected error occurred';
}

export const AuthorizationRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post('/register', {
    schema: { body: registrationSchema },
    handler: async (request, reply) => {
      try {
        const clientIP = request.ip;
        const registrationInput = {
          ...(request.body as CustodialRegistrationInput),
          ip: clientIP,
        };
        const registrationResult = await (app.authorization as AuthorizationComponent).register(
          registrationInput,
        );
        reply.code(200).send(registrationResult);
      } catch (error) {
        const errorMessage = parseErrorMessage((error as Error).message);
        reply.code(500).send({ error: errorMessage });
      }
    },
  });

  app.post('/activate-account', {
    schema: { body: activationSchema },
    handler: async (request, reply) => {
      try {
        const clientIP = request.ip;
        const activateInput = {
          ...(request.body as { code: string }),
          ip: clientIP,
        };
        const activationResult = await (
          app.authorization as AuthorizationComponent
        ).activateAccount(activateInput.code, clientIP);
        reply.code(200).send(activationResult);
      } catch (error) {
        const errorMessage = parseErrorMessage((error as Error).message);
        reply.code(500).send({ error: errorMessage });
      }
    },
  });

  app.post('/create-affiliate', {
    schema: { body: partnerDetailsSchema },
    handler: async (request, reply) => {
      try {
        const partnerDetails = request.body as PartnerDetails;
        await (app.authorization as AuthorizationComponent).createAffiliate(partnerDetails);
        reply.code(201).send({ message: 'Affiliate partner created successfully' });
      } catch (error) {
        const errorMessage = parseErrorMessage((error as Error).message);
        reply.code(500).send({ error: errorMessage });
      }
    },
  });
};
