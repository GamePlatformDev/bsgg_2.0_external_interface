import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync } from 'fastify';
import { v4 as uuidv4 } from 'uuid';

import {
  AleaGamesBalanceResponse,
  AleaGamesError,
  AleaGamesErrorGeneral,
  AleaGamesTransactionRequest,
} from './aleagames.types';

export const AleaGamesRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.get('/test', async (request, reply) => {
    reply.code(200).send({ status: { code: 200, status: 'success', message: 'ok' } });
  });

  app.get('/games/:page', async (request, reply) => {
    try {
      const { page } = request.params as { page: number };
      const data = app.aleaGames?.isDev()
        ? await app.aleaGames?.availableGames(page || 0)
        : await app.aleaGames?.gamesReady(page || 0);
      reply.code(200).send({
        data: data?.data,
        status: { code: 200, status: 'success' },
      });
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

  app.get('/sessions/:casinoSessionId', async (request, reply) => {
    const { casinoSessionId } = request.params as { casinoSessionId: string };
    const providedDigest = request.headers['digest'] as string;

    try {
      // if (!providedDigest || !providedDigest.startsWith('SHA-512=')) {
      //   return reply.code(403).send({
      //     status: 'DENIED',
      //     code: 'SESSION_EXPIRED',
      //     message: 'Invalid or missing signature',
      //   });
      // }

      // const providedSignature = providedDigest.split('=')[1];
      // app.aleaGames?.validateSignature(casinoSessionId, providedSignature);
      // if (app.aleaGames?.validateSignature(casinoSessionId, providedSignature)) {
      //   return reply.code(403).send({
      //     status: 'DENIED',
      //     code: 'SESSION_EXPIRED',
      //     message: 'Invalid signature',
      //   });
      // }
      const response = await app.aleaGames?.getUserSession(casinoSessionId);
      console.log(response);
      return reply.code(200).send(response);
    } catch (error) {
      return reply.code(500).send({
        status: 'ERROR',
        code: 'GENERAL_ERROR',
        message: 'Unable to process the request',
      });
    }
  });

  app.get('/players/:casinoPlayerId/balance', async (request, reply) => {
    const { casinoPlayerId } = request.params as { casinoPlayerId: string };
    const { currency, casinoSessionId, gameId, softwareId, integratorId } = request.query as {
      currency: string;
      casinoSessionId: string;
      gameId: string;
      softwareId: string;
      integratorId: string;
    };
    const providedDigest = (request.headers['digest'] as string)
      .replace(/"/g, '')
      .replace(/\[/g, '')
      .replace(/\]/g, '');
    try {
      console.log({
        query: request.query,
        providedDigest,
      });
      if (!providedDigest || !providedDigest.startsWith('SHA-512=')) {
        return reply.code(500).send({
          status: 'ERROR',
          code: 'INVALID_REQUEST',
          message: 'Invalid signature',
        });
      }

      if (
        !app.aleaGames?.validateBalanceSignature(
          casinoSessionId,
          currency,
          gameId,
          integratorId,
          softwareId,
          providedDigest,
        )
      ) {
        return reply.code(500).send({
          status: 'ERROR',
          code: 'INVALID_REQUEST',
          message: 'Invalid signature',
        });
      }

      const [userId, walletCurrencyCode, gameCurrencyCode] = casinoPlayerId.split('_');
      if (gameCurrencyCode !== currency) {
        return reply.code(500).send({
          status: 'ERROR',
          code: 'INVALID_REQUEST',
          message: 'Invalid currency',
        });
      }

      const playerBalance = await app.aleaGames?.getPlayerBalance(casinoPlayerId, currency, gameId);
      const response: AleaGamesBalanceResponse = {
        realBalance: playerBalance?.realBalance || 0.0,
        bonusBalance: playerBalance?.bonusBalance || 0.0,
      };

      return reply.code(200).send(response);
    } catch (error) {
      return reply.code(500).send({
        status: 'ERROR',
        code: 'GENERAL_ERROR',
        message: 'Unable to process the request',
      });
    }
  });

  app.post('/transactions', async (request, reply) => {
    const body = request.body as AleaGamesTransactionRequest;
    const providedDigest = (request.headers['digest'] as string)
      .replace(/"/g, '')
      .replace(/\[/g, '')
      .replace(/\]/g, '');

    try {
      console.log('aleagames transaction request', body);

      console.log({
        query: request.query,
        providedDigest,
        rawBody: request.rawBody?.toString('utf8'),
      });
      if (!providedDigest || !providedDigest.startsWith('SHA-512=')) {
        return reply.code(500).send({
          status: 'DENIED',
          code: 'INVALID_REQUEST',
          message: 'Missing or malformed signature',
        });
      }

      const isBet = body.type === 'BET' || body.type === 'BET_WIN';
      if (isBet && (await app.aleaGames?.isSessionExpirated(body.casinoSessionId))) {
        return reply.code(403).send({
          status: 'DENIED',
          code: 'SESSION_EXPIRED',
          message: "The casinoSessionId is no longer valid on the Operator's platform",
        });
      }

      if (isBet && (await app.aleaGames?.isBetDeclined(body.id))) {
        return reply.code(403).send({
          status: 'DENIED',
          code: 'BET_DENIED',
          message: 'The bet is rejected due to some other business logic',
        });
      }

      if (
        !app.aleaGames?.validateBalanceSignature(
          request.rawBody?.toString('utf8') || '',
          '',
          '',
          '',
          '',
          providedDigest,
        )
      ) {
        return reply.code(500).send({
          status: 'ERROR',
          code: 'INVALID_REQUEST',
          message: 'Invalid signature',
        });
      }

      console.log({
        type: body.type,
        promoType: body.promoType,
      });
      if (body.type == 'PROMO_PAYOUT' && body.promoType == 'OPERATOR_FREE_SPIN') {
        try {
          const response = await app.aleaGames?.processFreeSpinsRequest(request as any);
          return reply.code(200).send(response);
        } catch (error: any) {
          console.error(
            JSON.stringify({
              message: error.message,
              stack: error.stack,
              name: error.name,
              fullError: error,
            }),
          );
          return reply.code(500).send({
            status: 'ERROR',
            code: 'GENERAL_ERROR',
            message: 'Unable to process free spins',
          });
        }
      }

      const currency = body.currency;
      const casinoPlayerId = body.player.casinoPlayerId;
      const [userId, walletCurrencyCode, gameCurrencyCode] = casinoPlayerId.split('_');
      if (gameCurrencyCode !== currency) {
        return reply.code(500).send({
          status: 'ERROR',
          code: 'INVALID_REQUEST',
          message: 'Invalid currency',
        });
      }

      const response = await app.aleaGames?.processPlay(body);

      console.log({
        response,
      });

      return reply.code(200).send(response);
    } catch (error) {
      if ((error as AleaGamesErrorGeneral).details?.message === 'Insufficient Funds') {
        return reply.code(403).send({
          status: 'DENIED',
          code: 'INSUFFICIENT_FUNDS',
          message: 'Not enough funds',
        });
      }

      if (
        (error as AleaGamesErrorGeneral).details?.description === 'Casino game id was not passed'
      ) {
        const isBet = body.type === 'BET' || body.type === 'BET_WIN';
        const errorCode = isBet ? 404 : 500;
        const status = isBet ? 'DENIED' : 'ERROR';
        const code = isBet ? 'GAME_NOT_ALLOWED' : 'INVALID_REQUEST';
        return reply.code(errorCode).send({
          status,
          code,
          message: 'The game doesn’t exist',
        });
      }

      return reply.code(500).send({
        status: 'ERROR',
        code: 'GENERAL_ERROR',
        message: 'Unable to process the transaction',
      });
    }
  });
};
