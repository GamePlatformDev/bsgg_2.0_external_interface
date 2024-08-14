import { AppServer } from '@bsgg/app.types';
import { KYCComponent } from '@bsgg/components/kyc/kyc.component';
import { SumsubWebhookBody } from '@bsgg/components/kyc/kyc.types';
import config from '@bsgg/config';
import crypto from 'crypto';
import { FastifyPluginAsync, FastifyRequest } from 'fastify';

const secretKey = config.get('sumsub.webHookSecretKey');

const verifyWebhookSender = (req: FastifyRequest): boolean => {
  const payloadDigest = req.headers['x-payload-digest'] as string;
  const payloadDigestAlg = req.headers['x-payload-digest-alg'] as string;

  if (!payloadDigest || !payloadDigestAlg || req.rawBody === undefined) {
    return false;
  }

  const algoMap = {
    HMAC_SHA1_HEX: 'sha1',
    HMAC_SHA256_HEX: 'sha256',
    HMAC_SHA512_HEX: 'sha512',
  };

  const algo = algoMap[payloadDigestAlg as keyof typeof algoMap];
  if (!algo) return false;

  const calculatedDigest = crypto.createHmac(algo, secretKey).update(req.rawBody).digest('hex');

  return calculatedDigest === payloadDigest;
};

const webhookSchema = {
  body: {
    type: 'object',
    properties: {
      applicantId: { type: 'string' },
      inspectionId: { type: 'string' },
      correlationId: { type: 'string' },
      externalUserId: { type: 'string' },
      type: { type: 'string' },
      reviewResult: {
        type: 'object',
        properties: {
          reviewAnswer: { type: 'string' },
        },
        required: ['reviewAnswer'],
      },
      reviewStatus: { type: 'string' },
      createdAtMs: { type: 'string' },
      clientId: { type: 'string' },
    },
    required: ['applicantId', 'inspectionId', 'type', 'reviewStatus'],
  },
  headers: {
    type: 'object',
    properties: {
      'x-payload-digest': { type: 'string' },
      'x-payload-digest-alg': { type: 'string' },
    },
    required: ['x-payload-digest', 'x-payload-digest-alg'],
  },
};

export const KYCRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post<{ Body: SumsubWebhookBody }>(
    '/verification',
    {
      schema: webhookSchema,
      preHandler: async (request, reply) => {
        if (!verifyWebhookSender(request)) {
          return reply.code(403).send({ error: 'Invalid webhook signature' });
        }
      },
    },
    async (request, reply) => {
      console.log('Sumsub KYC webhook received:', request.body);
      try {
        const response = await (app.kyc as KYCComponent).handleWebhook(request.body);
        return reply.code(200).send(response);
      } catch (err) {
        console.error('Error in Sumsub KYC webhook handler:', err);
        return reply.code(500).send({ error: 'Internal Server Error' });
      }
    },
  );
};
