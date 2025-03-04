import { AppServer } from '@bsgg/app.types';
import { RupeepayComponent } from '@bsgg/components/rupeepay/rupeepay.component';
import { RupeepayCallbackPayload } from '@bsgg/components/rupeepay/rupeepay.types';
import config from '@bsgg/config';
import { FastifyPluginAsync, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';

/**
 * Middleware to verify callback signature before processing
 */
const verifySignatureMiddleware =
  (rupeepay: RupeepayComponent) =>
  async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    try {
      const requestBody = request.body as RupeepayCallbackPayload;
      const rupeepayConfig = config.get('rupeepay');

      // Verify the hash
      const isValid = rupeepay.verifyCallbackHash(
        rupeepayConfig.midcode,
        requestBody.transaction_id,
        requestBody.amount,
        rupeepayConfig.midsecret,
        requestBody.hash,
      );

      if (!isValid) {
        console.log('Rupeepay error - Signature verification failed');
        // Still return 200 to the payment provider but don't process
        reply.code(200).send({ status: 'ok' });
        throw new Error('Execution interrupted due to signature verification failure');
      }
    } catch (error) {
      // Type guard to check if error is an Error object
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      console.log(`Rupeepay callback verification error: ${errorMessage}`);
      reply.code(200).send({ status: 'ok' });
      throw error;
    }
  };

/**
 * Schema for the callback endpoint
 */
const callbackSchema = {
  body: {
    type: 'object',
    properties: {
      status: { type: 'string' },
      transaction_id: { type: 'string' },
      merchant_ref_no: { type: 'string' },
      amount: { type: 'string' },
      hash: { type: 'string' },
      payment_method: { type: 'string' },
      payment_currency: { type: 'string' },
      customer_email: { type: 'string' },
      custom_field_1: { type: 'string' },
      custom_field_2: { type: 'string' },
      custom_field_3: { type: 'string' },
      custom_field_4: { type: 'string' },
      custom_field_5: { type: 'string' },
    },
    required: ['status', 'transaction_id', 'merchant_ref_no', 'amount', 'hash'],
  },
  headers: {
    type: 'object',
  },
};

export const RupeepayRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  // Get RupeepayComponent instance from app
  const rupeepay = app.rupeepay as RupeepayComponent;

  // Register form body parser
  app.register(import('@fastify/formbody'));
  app.post(
    '/callback',
    {
      schema: callbackSchema,
      preHandler: verifySignatureMiddleware(rupeepay),
    },
    async (request, reply) => {
      const response = await (app.rupeepay as RupeepayComponent).processPaymentCallback(
        request.body as RupeepayCallbackPayload,
      );
      reply.code(200).send(response);
    },
  );

  // app.post(
  //   '/cashout-callback',
  //   {
  //     schema: callbackSchema,
  //   },
  //   async (request, reply) => {
  //     const response = await (app.rupeepay as RupeepayComponent).processWithdrawalCallback(
  //       request.body as RupeepayWithdrawalCallbackPayload,
  //     );
  //     reply.code(200).send(response);
  //   },
  // );
};
