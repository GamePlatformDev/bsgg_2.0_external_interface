import { AppServer } from "@bsgg/app.types";
import { PayazaComponent } from "@bsgg/components/payaza/payaza.component";
import {
  CashOutCallbackBody,
  TransactionCallbackBody,
} from "@bsgg/components/payaza/payaza.types";
import { FastifyPluginAsync, FastifyPluginOptions } from "fastify";
import config from "@bsgg/config";

const encodedAPIKey = config.get('payaza.encodedApiKey');

const authMiddleware = async (request, reply, next) => {
  const authentication = request.headers['authentication'];
  const payload = JSON.stringify(request.body);

  if (!authentication) {
    reply.code(403);
    throw new Error('Not authorized');
  }

  // Compare the generated signature with the signature from request headers
  if (authentication !== encodedAPIKey) {
    reply.code(403);
    throw new Error('Signature verification failed');
  }

  next();
};

const headersSchema = {
  type: 'object',
  properties: {
    Signature: { type: 'string' },
  },
  required: ['authentication'],
};

const schema = {
  depositCallback: {
    body: {
      type: "object",
      properties: {
        transaction_reference: { type: "string" },
        merchant_reference: { type: "string" },
        transaction_status: { type: "string" },
        transaction_fee: { type: "string" },
        amount_received: { type: "string" },
        initiated_date: { type: "string" },
        current_status_date: { type: "string" },
        received_from: { type: "object" },
      },
      required: [
        "transaction_reference",
        "merchant_reference",
        "transaction_status",
        "transaction_fee",
        "amount_received",
        "initiated_date",
        "current_status_date",
        "received_from",
      ],
    },
    headers: headersSchema,
  },

  cashoutCallback: {
    body: {
      type: "object",
      properties: {
        transaction_reference: { type: "string" },
        transaction_status: { type: "string" },
        transaction_fee: { type: "number" },
        amount_received: { type: "number" },
        sent_to: {
          type: "object",
          properties: {
            account_name: { type: "string" },
            account_number: { type: "string" },
            bank_name: { type: "string" },
          },
          required: ["account_name", "account_number", "bank_name"],
        },
        initiated_date: { type: "string", format: "date-time" },
        current_status_date: { type: "string", format: "date-time" },
      },
      required: [
        "transaction_reference",
        "transaction_status",
        "transaction_fee",
        "amount_received",
        "sent_to",
        "initiated_date",
        "current_status_date",
      ],
    },
    headers: headersSchema,
  },
};

export const PayazaRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    "/callback",
    {
      preHandler: authMiddleware,
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.payaza as PayazaComponent).callBackHandler(
        request.body as TransactionCallbackBody,
      );
      reply.code(200).send(response);
    },
  );

  app.post(
    "/cashout-callback",
    {
      preHandler: authMiddleware,
      schema: schema.cashoutCallback,
    },
    async (request, reply) => {
      const response = await (
        app.payaza as PayazaComponent
      ).cashOutCallBackHandler(request.body as CashOutCallbackBody);
      reply.code(200).send(response);
    },
  );
};
