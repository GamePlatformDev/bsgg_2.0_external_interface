import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync, FastifyPluginOptions } from 'fastify';

import { BetswapComponent } from './betswap.component';

export const BetswapRouter: FastifyPluginAsync = async (
  app: AppServer,
  options: FastifyPluginOptions,
) => {
  app.get('/user/balance', {}, async (request, reply) => {
    const { balance } = await (app.betswap as BetswapComponent).getUserBalance({ vykingId: 123 });
    reply.code(200).send(balance);
  });
};
