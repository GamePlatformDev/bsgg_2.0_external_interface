import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync } from 'fastify';
import { v4 as uuidv4 } from 'uuid';

import { AleaGamesError } from './aleagames.types';

export const AleaGamesRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.get('/test', async (request, reply) => {
    reply.code(200).send({ status: { code: 200, status: 'success', message: 'ok' } });
  });

  app.get('/games', async (request, reply) => {
    try {
      const data = await app.aleaGames?.availableGames();
      reply.code(200).send({ status: { code: 200, status: 'success' }, data });
    } catch (error) {
      const errorMessage = (error as AleaGamesError).message || 'An unknown error occurred';
      reply.code(500).send({ status: { code: 500, status: 'error', message: errorMessage } });
    }
  });

  app.get('/launch/:gameId', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const {
      casinoSessionId = uuidv4(),
      environmentId = 1085,
      locale = 'en',
      device = 'DESKTOP',
      gameMode = 'REAL',
      lobbyUrl = 'https://www.aleaplay.com',
      depositUrl = 'https://www.aleaplay.com/deposit',
      rcinterval,
      rcelapsed,
      historyUrl,
    } = request.query as Record<string, string>;

    if (!app.aleaGames) {
      reply
        .code(503)
        .send({ status: { code: 503, status: 'error', message: 'Service Unavailable' } });
      return;
    }
    reply.code(200).send({
      status: { code: 200, status: 'success' },
      launchUrl: await app.aleaGames.launchGame(
        gameId,
        casinoSessionId,
        environmentId.toString(),
        locale,
        device,
        gameMode,
        lobbyUrl,
        depositUrl,
        rcinterval,
        rcelapsed,
        historyUrl,
      ),
    });
  });
};
