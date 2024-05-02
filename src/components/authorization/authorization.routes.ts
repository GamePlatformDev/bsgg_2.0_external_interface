import { AppServer } from '@bsgg/app.types';
import AuthorizationComponent from '@bsgg/components/authorization/authorization.component';
import { CustodialRegistrationInput } from '@bsgg/components/authorization/authorization.types';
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

export const AuthorizationRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post('/register', {
    schema: { body: registrationSchema },
    handler: async (request, reply) => {
      const clientIP = request.ip;
      const registrationInput = {
        ...(request.body as CustodialRegistrationInput),
        ip: clientIP,
      };
      const registrationResult = await (app.authorization as AuthorizationComponent).register(
        registrationInput,
      );
      reply.code(200).send(registrationResult);
    },
  });

  app.post('/activate-account', {
    schema: { body: activationSchema },
    handler: async (request, reply) => {
      const clientIP = request.ip;
      const registrationInput = {
        ...(request.body as { code: string }),
      };
      const registrationResult = await (
        app.authorization as AuthorizationComponent
      ).activateAccount(registrationInput.code, clientIP);
      reply.code(200).send(registrationResult);
    },
  });
};
