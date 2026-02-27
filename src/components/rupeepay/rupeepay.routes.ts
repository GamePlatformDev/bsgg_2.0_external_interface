import { AppServer } from '@bsgg/app.types';
import { RupeepayComponent } from '@bsgg/components/rupeepay/rupeepay.component';
import {
  RupeepayCallbackPayload,
  RupeepayWithdrawalCallbackPayload,
} from '@bsgg/components/rupeepay/rupeepay.types';
import config from '@bsgg/config';
import { FastifyPluginAsync, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';

/**
 * Middleware to verify deposit callback signature before processing
 */
const verifyDepositSignatureMiddleware =
  (rupeepay: RupeepayComponent) =>
  async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    try {
      const requestBody = request.body as RupeepayCallbackPayload;
      const rupeepayConfig = config.get('rupeepay');

      // Get transaction ID from either new or legacy field
      const transactionId = requestBody.txid || requestBody.transaction_id;

      if (!transactionId) {
        console.log('Rupeepay error - Missing transaction ID');
        reply.code(200).send({ status: 'ok' });
        throw new Error('Missing transaction ID in callback request');
      }

      // Define currency constants to avoid magic strings
      const CURRENCY = {
        PKR: 'PKR',
        INR: 'INR',
      };

      // Use a more scalable approach with a currency-to-secret mapping
      // This ensures that when new currencies are added, we only need to update the mapping
      const currencySecretMap: Record<string, string> = {
        [CURRENCY.PKR]: rupeepayConfig.walletMidSecret,
        // Add more currency mappings here as needed:
        // [CURRENCY.INR]: rupeepayConfig.specialMidSecret,
      };

      // Get the appropriate midsecret based on the currency or use default
      const midsecret = currencySecretMap[requestBody.currency || ''] || rupeepayConfig.midsecret;

      // Verify the hash
      const isValid = rupeepay.verifyCallbackHash(
        requestBody.sid,
        transactionId,
        requestBody.amount,
        midsecret,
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
    }
  };

/**
 * Middleware to verify withdrawal callback signature before processing
 * Following the parameters from section 4.2.3 of the API documentation
 */
const verifyWithdrawalSignatureMiddleware =
  (rupeepay: RupeepayComponent) =>
  async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    try {
      const requestBody = request.body as RupeepayWithdrawalCallbackPayload;
      const rupeepayConfig = config.get('rupeepay');

      // Check required fields according to section 4.2.3
      if (
        !requestBody.key ||
        !requestBody.payoutid ||
        !requestBody.amount ||
        !requestBody.status ||
        !requestBody.hash
      ) {
        console.log('Rupeepay error - Missing required withdrawal callback fields');
        reply.code(200).send({ status: 'ok' });
        throw new Error('Missing required fields in withdrawal callback request');
      }

      let midsecret = rupeepayConfig.payoutMidsecret;

      if (requestBody.key === rupeepayConfig.walletMidCode) {
        midsecret = rupeepayConfig.walletMidSecret;
      } else if (requestBody.key === rupeepayConfig.payoutMidcode) {
        midsecret = rupeepayConfig.payoutMidsecret;
      }
      // Verify the hash using withdrawal callback format
      // Format: SHA256(key + payoutid + amount (with 2 decimal points) + midsecret)
      const isValid = rupeepay.verifyWithdrawalCallbackHash(
        requestBody.key,
        requestBody.payoutid,
        requestBody.amount,
        midsecret,
        requestBody.hash,
      );

      if (!isValid) {
        console.log('Rupeepay error - Withdrawal callback signature verification failed');
        // Still return 200 to the payment provider but don't process
        reply.code(200).send({ status: 'ok' });
        throw new Error('Execution interrupted due to withdrawal signature verification failure');
      }
    } catch (error) {
      // Type guard to check if error is an Error object
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      console.log(`Rupeepay withdrawal callback verification error: ${errorMessage}`);
      reply.code(200).send({ status: 'ok' });
      throw error;
    }
  };

/**
 * Schema for the deposit callback endpoint
 * Following documentation from 4.1.4 Callback – Postback Parameter (POST)
 */
const depositCallbackSchema = {
  body: {
    type: 'object',
    properties: {
      // New documented fields
      sid: { type: 'string' }, // Mid code
      txid: { type: 'string' }, // Transaction id
      amount: { type: 'string' }, // Transaction amount
      status: { type: 'string' }, // Transaction status (APPROVED / DECLINED / PENDING)
      currency: { type: 'string' }, // Currency
      Ref1: { type: 'string' }, // Custom value
      message: { type: 'string' }, // Response message
      hash: { type: 'string' }, // Sha256(midcode+txid+amt+midsecret)
      payby: { type: 'string' }, // NB or UPI or Blank
      vpa: { type: 'string' }, // VPA/UPI ID used

      // Legacy fields for backward compatibility
      transaction_id: { type: 'string' },
      merchant_ref_no: { type: 'string' },
      payment_method: { type: 'string' },
      payment_currency: { type: 'string' },
      customer_email: { type: 'string' },
      custom_field_1: { type: 'string' },
      custom_field_2: { type: 'string' },
      custom_field_3: { type: 'string' },
      custom_field_4: { type: 'string' },
      custom_field_5: { type: 'string' },
    },
    // Accept either new field names or legacy field names
    anyOf: [
      { required: ['sid', 'txid', 'amount', 'status', 'hash'] },
      { required: ['status', 'transaction_id', 'merchant_ref_no', 'amount', 'hash'] },
    ],
  },
  headers: {
    type: 'object',
  },
};

/**
 * Schema for the withdrawal callback endpoint
 * Following documentation from 4.2.3 Callback Parameters for Withdrawal/Payout
 */
const withdrawalCallbackSchema = {
  body: {
    type: 'object',
    properties: {
      key: { type: 'string' }, // MID code
      payoutid: { type: 'string' }, // Payout Transaction id
      reference1: { type: 'string' }, // Payout merchant reference ID
      amount: { type: 'string' }, // Payout amount
      status: { type: 'string' }, // Payout Status: APPROVED, DECLINED, PENDING, IN-PROCESS
      remark: { type: 'string' }, // Payout remark message
      hash: { type: 'string' }, // Sha256 (key + payoutid + amount (with 2 decimal points) + midsecret)
      payoutby: { type: 'string' }, // Batch or Instant
      utrnumber: { type: 'string' }, // The unique transaction reference
    },
    required: ['key', 'payoutid', 'reference1', 'amount', 'status', 'hash', 'payoutby'],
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
      schema: depositCallbackSchema,
      preHandler: verifyDepositSignatureMiddleware(rupeepay),
    },
    async (request, reply) => {
      const response = await (app.rupeepay as RupeepayComponent).processPaymentCallback(
        request.body as RupeepayCallbackPayload,
      );
      reply.code(200).send(response);
    },
  );

  app.post(
    '/cashout-callback',
    {
      schema: withdrawalCallbackSchema,
      preHandler: verifyWithdrawalSignatureMiddleware(rupeepay),
    },
    async (request, reply) => {
      try {
        const payload = request.body as RupeepayWithdrawalCallbackPayload;
        await (app.rupeepay as RupeepayComponent).processWithdrawalCallback(payload);

        // Return simple 'status: ok' response for withdrawal callback
        // This is the expected response format for section 4.2.3 callbacks
        reply.code(200).send({ status: 'ok' });
      } catch (error) {
        // Log the error but still return the standard response to the payment gateway
        console.error(
          `Error processing withdrawal callback: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
        // Always return a 200 status with 'status: ok' to the payment gateway
        reply.code(200).send({ status: 'ok' });
      }
    },
  );
};
