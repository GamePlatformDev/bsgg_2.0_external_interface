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

      // Verify the hash
      const isValid = rupeepay.verifyCallbackHash(
        rupeepayConfig.midcode,
        transactionId,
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
 * Middleware to verify withdrawal callback signature before processing
 * For the updated success response format
 */
const verifyWithdrawalSignatureMiddleware =
  (rupeepay: RupeepayComponent) =>
  async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    try {
      const requestBody = request.body as RupeepayWithdrawalCallbackPayload;
      const rupeepayConfig = config.get('rupeepay');

      // Validate the structure of the callback payload
      if (
        !requestBody.success ||
        !requestBody.data ||
        !requestBody.midcode ||
        !requestBody.request_type
      ) {
        console.log('Rupeepay error - Invalid withdrawal callback format');
        reply.code(200).send({ status: 'ok' });
        throw new Error('Invalid withdrawal callback format');
      }

      // Extract required fields from the data object
      const { transaction_id, merchant_ref_no, amount, status, hash } = requestBody.data;

      if (!transaction_id || !merchant_ref_no || !amount || !status || !hash) {
        console.log('Rupeepay error - Missing required fields in withdrawal callback data');
        reply.code(200).send({ status: 'ok' });
        throw new Error('Missing required fields in withdrawal callback data');
      }

      // Verify the hash using withdrawal response format
      const isValid = rupeepay.verifyWithdrawalResponseHash(
        rupeepayConfig.payoutMidcode,
        transaction_id,
        merchant_ref_no,
        status,
        String(amount),
        rupeepayConfig.payoutMidsecret,
        hash,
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
 * Following documentation from 4.2.4 Sample Withdrawal Request and Response (Success Response)
 */
const withdrawalCallbackSchema = {
  body: {
    type: 'object',
    properties: {
      success: { type: 'boolean' },
      midcode: { type: 'string' },
      request_type: { type: 'string' },
      merchant_ref_no: { type: 'string' },
      error: { type: ['null', 'array'] },
      data: {
        type: 'object',
        properties: {
          transaction_id: { type: 'string' },
          merchant_ref_no: { type: 'string' },
          amount: { type: ['number', 'string'] },
          currency: { type: 'string' },
          country: { type: 'string' },
          status: { type: 'string' },
          hash: { type: 'string' },
          payout_type: { type: 'string' },
          message: { type: 'string' },
          transaction_date: { type: 'string' },
          custom_field_1: { type: 'string' },
          custom_field_2: { type: 'string' },
          custom_field_3: { type: 'string' },
          custom_field_4: { type: 'string' },
          custom_field_5: { type: 'string' },
        },
        required: ['transaction_id', 'merchant_ref_no', 'amount', 'status', 'hash'],
      },
    },
    required: ['success', 'midcode', 'request_type', 'merchant_ref_no', 'data'],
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

        reply.code(200).send({
          success: true,
          message: 'Received',
        });
      } catch (error) {
        // Log the error but still return a success response to the payment gateway
        console.error(
          `Error processing withdrawal callback: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
        reply.code(200).send({
          success: true,
          message: 'Received',
        });
      }
    },
  );
};
