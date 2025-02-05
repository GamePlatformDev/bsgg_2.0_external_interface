import { AppServer } from '@bsgg/app.types';
import {
  AstropayDepositRequestPayload,
  AstropayWithdrawRequestPayload,
} from '@bsgg/components/astropay/astropay.types';
import {
  FastifyPluginAsync,
  FastifyPluginOptions,
  FastifyReply,
  FastifyRequest,
  HookHandlerDoneFunction,
  RequestGenericInterface,
} from 'fastify';

function authHook(request: FastifyRequest, reply: FastifyReply, done: HookHandlerDoneFunction) {
  const { astropay } = request.server as AppServer;
  if (!astropay) {
    reply.code(503).send('Service Unavailable');
    return;
  }
  const signature = request.headers['signature'];
  if (!signature) {
    reply.code(401).send('Not Authorized');
    return;
  }
  const isSignatureValid = astropay.verifySignature(request.rawBody as Buffer, <string>signature);
  if (!isSignatureValid) {
    reply.code(401).send('Not Authorized');
  }
  done();
}

const headersSchema = {
  type: 'object',
  properties: {
    Signature: { type: 'string' },
  },
  required: ['Signature'],
};

const schema = {
  deposit: {
    body: {
      type: 'object',
      properties: {
        deposit_external_id: { type: 'string', maxLength: 128 },
        merchant_deposit_id: { type: 'string', maxLength: 256 },
        deposit_user_id: { type: 'string', maxLength: 32 },
        merchant_user_id: { type: 'string', maxLength: 64 },
        status: { type: 'string', maxLength: 32 },
        end_status_date: { type: 'string', format: 'date-time' },
      },
      required: [
        'deposit_external_id',
        'merchant_deposit_id',
        'merchant_user_id',
        'status',
        'end_status_date',
      ],
    },
    headers: headersSchema,
  },
  withdrawal: {
    body: {
      type: 'object',
      properties: {
        merchant_cashout_id: { type: 'string', maxLength: 128 },
        cashout_user_id: { type: 'string', maxLength: 64 },
        status: { type: 'string', maxLength: 32 },
        end_status_date: { type: 'string', format: 'date-time' },
        cashout_id: { type: 'string', maxLength: 64 },
      },
      required: ['merchant_cashout_id', 'status', 'cashout_id'],
    },
    headers: headersSchema,
  },
};

interface DepositCallbackPayload extends RequestGenericInterface {
  Body: AstropayDepositRequestPayload;
}

// TODO refactor
interface WithdrawCallbackPayload extends RequestGenericInterface {
  Body: AstropayWithdrawRequestPayload;
}

export const AstropayRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post<DepositCallbackPayload>(
    '/deposit',
    {
      preHandler: [authHook],
      schema: schema.deposit,
      config: { rawBody: true },
    },
    async (request: FastifyRequest<DepositCallbackPayload>, reply) => {
      if (!app.astropay) {
        return reply.code(503).send('Service Unavailable');
      }
      try {
        const { code = 200, result, message } = await app.astropay.processDeposit(request.body);
        reply.code(code).send({ result, message });
      } catch (err) {
        const { message } = err as Error;
        reply.code(500).send({ message });
      }
    },
  );

  app.post<WithdrawCallbackPayload>(
    '/withdrawal',
    {
      preHandler: [authHook],
      schema: schema.withdrawal,
      config: { rawBody: true },
    },
    async (request: FastifyRequest<WithdrawCallbackPayload>, reply) => {
      if (!app.astropay) {
        return reply.code(503).send('Service Unavailable');
      }
      try {
        const { code = 200, result, message } = await app.astropay.processWithdrawal(request.body);
        reply.code(code).send({ result, message });
      } catch (err) {
        const { message } = err as Error;
        reply.code(500).send({ message });
      }
    },
  );
};
