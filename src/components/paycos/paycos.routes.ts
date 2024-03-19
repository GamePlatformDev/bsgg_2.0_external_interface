import { AppServer } from '@bsgg/app.types';
import { PaycosComponent } from '@bsgg/components/paycos/paycos.component';
import {
  CallbackBody,
  CashOutCallbackBody,
  SignatureVerificationCallbackBody,
} from '@bsgg/components/paycos/paycos.types';
import crypto from 'crypto';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

const authMiddleware = async (request, reply, next) => {
  try {
    const receivedSignature = request.body.signature;
    const parameters = request.body as SignatureVerificationCallbackBody;

    if (!compareSignatures(receivedSignature, parameters)) {
      reply.code(403).send({ error: 'Verification failed' });
      return;
    }

    next();
  } catch (error) {
    reply.code(500).send({ error: 'Internal Server Error' });
  }
};

function generateHash(parameters: SignatureVerificationCallbackBody): string {
  const { token: secretToken, ...params } = parameters;
  const sortedParams = JSON.stringify(params, Object.keys(params).sort());
  return crypto.createHmac('sha512', secretToken).update(sortedParams).digest('hex');
}

function compareSignatures(
  receivedSignature: string,
  parameters: SignatureVerificationCallbackBody,
): boolean {
  const generatedSignature = generateHash(parameters);
  const bufferA = Buffer.from(receivedSignature, 'hex');
  const bufferB = Buffer.from(generatedSignature, 'hex');

  return bufferA.length === bufferB.length && crypto.timingSafeEqual(bufferA, bufferB);
}

const headersSchema = {
  type: 'object',
  properties: {
    Signature: { type: 'string' },
  },
};

const schema = {
  depositCallback: {
    body: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        type: { type: 'string' },
        status: { type: 'string' },
        extraReturnParam: { type: 'string' },
        orderNumber: { type: 'string' },
        amount: { type: 'number' },
        currency: { type: 'string' },
        gatewayAmount: { type: 'number' },
        gatewayCurrency: { type: 'string' },
        gatewayDetails: {
          type: 'object',
          additionalProperties: true,
        },
        parent_token: { type: 'string' },
        walletToken: { type: 'string' },
        declinationReason: { type: 'string' },
        customer_ip: { type: 'string' },
        signature: { type: 'string' },
      },
      required: [
        'token',
        'type',
        'status',
        'amount',
        'currency',
        'gatewayAmount',
        'gatewayCurrency',
        'parent_token',
        'signature',
      ],
    },
    headers: headersSchema,
  },

  cashoutCallback: {
    body: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        type: { type: 'string' },
        status: { type: 'string' },
        extraReturnParam: { type: 'string' },
        orderNumber: { type: 'string' },
        amount: { type: 'number' },
        currency: { type: 'string' },
        gatewayAmount: { type: 'number' },
        gatewayCurrency: { type: 'string' },
        gatewayDetails: {
          type: 'object',
          additionalProperties: true,
        },
        parent_token: { type: 'string' },
        walletToken: { type: 'string' },
        declinationReason: { type: 'string' },
        customer_ip: { type: 'string' },
        signature: { type: 'string' },
      },
      required: [
        'token',
        'type',
        'status',
        'amount',
        'currency',
        'gatewayAmount',
        'gatewayCurrency',
        'parent_token',
        'signature',
      ],
    },
    headers: headersSchema,
  },
};

export const PaycosRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      preHandler: authMiddleware,
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.paycos as PaycosComponent).callBackHandler(
        request.body as CallbackBody,
      );
      reply.code(200).send(response);
    },
  );
  app.post(
    '/cashout-callback',
    {
      preHandler: authMiddleware,
      schema: schema.cashoutCallback,
    },
    async (request, reply) => {
      const response = await (app.paycos as PaycosComponent).cashOutCallBackHandler(
        request.body as CashOutCallbackBody,
      );
      reply.code(200).send(response);
    },
  );
};
