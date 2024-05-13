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
};
