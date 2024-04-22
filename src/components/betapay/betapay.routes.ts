import { AppServer } from '@bsgg/app.types';
import { BetapayComponent } from '@bsgg/components/betapay/betapay.component';
import { CallbackBody } from '@bsgg/components/betapay/betapay.types';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

const headersSchema = {
  type: 'object',
};

const schema = {
  depositCallback: {
    body: {
      type: 'object',
      properties: {
        transaction_id: { type: 'number' },
        order_id: { type: 'string' },
        amount: { type: 'number' },
        currency_code: { type: 'string' },
        status: { type: 'string' },
        error_code: { type: 'string' },
        error_message: { type: 'string' },
      },
      required: ['transaction_id', 'order_id', 'status', 'amount', 'currency_code'],
    },
    headers: headersSchema,
  },
};

export const BetapayRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.post(
    '/callback',
    {
      schema: schema.depositCallback,
    },
    async (request, reply) => {
      const response = await (app.betapay as BetapayComponent).callBackHandler(
        request.body as CallbackBody,
      );
      reply.code(200).send(response);

      //@TODO
      // const requestBody = request.body as CallbackBody;
      // const transaction_id = [requestBody.transaction_id];
      // const transactionResponse = (await (app.betapay as BetapayComponent).getTransactionStatus(
      //   transaction_id,
      // )) as TransactionStatusBody;
      //
      // console.log(`Transaction id ${transaction_id}`);
      // console.log(`Transaction id ${JSON.stringify(transactionResponse)}`);
      // if (transactionResponse?.data[0]?.id) {
      //   const response = await (app.betapay as BetapayComponent).callBackHandler(
      //     request.body as CallbackBody,
      //   );
      //   reply.code(200).send(response);
      // } else {
      //   reply.code(400).send({
      //     message: 'Transaction not found',
      //   });
      // }
    },
  );
};
