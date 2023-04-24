import { AppServer } from '@bsgg/app.types';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

export const VykingRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.get('/user/balance', {}, async (request, reply) => {
    const { balance } = await (app.betswap as BetswapComponent).getUserBalance({ vykingId: 123 });
    reply.code(200).send(balance);
  });
};
