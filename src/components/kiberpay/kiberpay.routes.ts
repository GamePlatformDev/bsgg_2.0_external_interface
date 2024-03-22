import { AppServer } from '@bsgg/app.types';
import { KiberpayComponent } from '@bsgg/components/kiberpay/kiberpay.component';
import { CallbackBody, CashOutCallbackBody } from '@bsgg/components/kiberpay/kiberpay.types';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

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
        time_created: { type: 'string' },
        request_uid: { type: 'string' },
        merchant_uid: { type: 'string' },
        amount: { type: 'string' },
        fee: { type: 'string' },
        pan: { type: 'string' },
        phone: { type: 'string' },
        currency: { type: 'string' },
        callback_url: { type: 'string' },
        payment_method: { type: 'string' },
        status: { type: 'string' },
        time_status: { type: 'string' },
        comments: { type: 'string' },
        success_url: { type: 'string' },
        fail_url: { type: 'string' },
        return_url: { type: 'string' },
      },
      required: ['merchant_uid', 'amount', 'fee', 'status', 'currency', 'request_uid'],
    },
    headers: headersSchema, // Assuming headersSchema is defined elsewhere
  },
  cashoutCallback: {
    body: {
      type: 'object',
      properties: {
        time_created: { type: 'string' },
        request_uid: { type: 'string' },
        merchant_uid: { type: 'string' },
        amount: { type: 'string' },
        fee: { type: 'string' },
        pan: { type: 'string' },
        phone: { type: 'string' },
        currency: { type: 'string' },
        callback_url: { type: 'string' },
        payment_method: { type: 'string' },
        status: { type: 'string' },
        time_status: { type: 'string' },
        comments: { type: 'string' },
        success_url: { type: 'string' },
        fail_url: { type: 'string' },
        return_url: { type: 'string' },
      },
      required: ['status', 'amount', 'currency', 'fee', 'merchant_uid', 'request_uid'],
    },
    headers: headersSchema,
  },
};

export const KiberpayRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const requestBody = request.body as CallbackBody;
      const request_uid = requestBody.request_uid;
      const transactionResponse = (await (app.kiberpay as KiberpayComponent).getDepositStatus({
        request_uid,
      })) as CallbackBody;

      console.log(`Request Uid ${request_uid}`);
      console.log(`Request Uid ${JSON.stringify(transactionResponse)}`);
      if (transactionResponse?.merchant_uid?.trim() !== '') {
        const response = await (app.kiberpay as KiberpayComponent).callBackHandler(requestBody);
        reply.code(200).send(response);
      } else {
        reply.code(400).send({
          message: 'Transaction not found',
        });
      }
    },
  );
  app.post(
    '/cashout-callback',
    {
      schema: schema.cashoutCallback,
    },
    async (request, reply) => {
      const requestBody = request.body as CallbackBody;
      const request_uid = requestBody.request_uid;
      const transactionResponse = (await (app.kiberpay as KiberpayComponent).getCashoutStatus({
        request_uid,
      })) as CashOutCallbackBody;

      if (transactionResponse?.merchant_uid?.trim() !== '') {
        const response = await (app.kiberpay as KiberpayComponent).cashOutCallBackHandler(
          request.body as CashOutCallbackBody,
        );
        reply.code(200).send(response);
      } else {
        reply.code(400).send({
          message: 'Transaction not found',
        });
      }
    },
  );
};
