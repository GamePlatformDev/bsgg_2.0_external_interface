import { AppServer } from '@bsgg/app.types';
import crypto from 'crypto';
import { FastifyPluginAsync, FastifyReply, FastifyRequest, HookHandlerDoneFunction } from 'fastify';

function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply,
  done: HookHandlerDoneFunction,
) {
  const { softswiss } = request.server as AppServer;
  const signHeader = request.headers['x-request-sign'];
  const signature = Array.isArray(signHeader) ? signHeader[0] : signHeader ?? '';
  const signatureValid = softswiss?.checkSignature(request.rawBody as Buffer, signature);
  // if (!signatureValid) {
  //   reply.code(403).send({ code: 403, message: 'Forbidden', description: 'Invalid Signature' });
  //   return;
  // }
  done();
}

export const TigerGamesRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.post(
    '/player',
    // {
    //   preHandler: [authMiddleware],
    //   schema: schema.tiger.player,
    //   config: { rawBody: true },
    // },
    async (request, reply) => {
      console.log(request.body);
      console.log(request.rawBody);
      console.log(request.rawBody?.toString('utf-8'));
      console.log(request.headers);
      if (!app.tigerGames) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      const body = request.body;
      console.log('/tigergames/player', JSON.stringify(body, null, 2));
      //@ts-ignore
      const { access_token, hashkey, playerdetailsrequest } = body;
      // const response = await app.softswiss.processPlay(body);
      // handle error
      // if ((response as SoftswissError).status) {
      //   const error = response as SoftswissError;
      //   reply.code(error.status).send(error.body);
      //   return;
      // }

      // check for signature
      const clientSecret = app.tigerGames.getClientApiKey();
      const hash = crypto.createHash('md5').update(`${clientSecret}${access_token}`).digest('hex');

      if (hash !== hashkey) {
        return reply
          .code(403)
          .send({ code: 403, message: 'Forbidden', description: 'Invalid Signature' });
      }

      const response = await app.tigerGames.processPlayer(playerdetailsrequest);
      // const response = await app.tigerGames.processPlay(playerdetailsrequest);
      console.log('tigergames response', response);

      if (response.code && response.code !== 200) {
        return reply.code(response.code).send(response);
      }

      console.log('send to tiger');
      console.log({
        playerdetailsresponse: {
          status: {
            code: 200,
            status: 'OK',
            message: 'The request was successfully completed.',
          },
          accountid: response.userId,
          accountname: 'test',
          username: 'test',
          email: 'sergey.brezetskiy@gmail.com',
          balance: parseFloat((response.balance / 100).toFixed(2)) || 0,
          currencycode: 'USD',
          country_code: 'UA',
          firstname: 'test',
          lastname: 'test',
          gender: 'male',
          refreshtoken: playerdetailsrequest.token,
        },
      });

      // response normally
      reply.code(200).send({
        playerdetailsresponse: {
          status: {
            code: 200,
            status: 'OK',
            message: 'The request was successfully completed.',
          },
          accountid: response.userId,
          accountname: 'test',
          username: 'test',
          email: 'sergey.brezetskiy@gmail.com',
          balance: parseFloat((response.balance / 100).toFixed(2)) || 0,
          currencycode: 'USD',
          country_code: 'UA',
          firstname: 'test',
          lastname: 'test',
          gender: 'male',
          refreshtoken: playerdetailsrequest.token,
        },
      });
      // reply.code(200).send(response as SoftswissResponse);
    },
  );

  app.post(
    '/fund',
    // fund player url
    async (request, reply) => {
      // console.log(request.body);
      // console.log(request.rawBody);
      // console.log(request.rawBody?.toString('utf-8'));
      // console.log(request.headers);
      if (!app.tigerGames) {
        return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
      }
      const body = request.body;
      console.log('tigergames fund', JSON.stringify(body, null, 2));

      //@ts-ignore
      const { access_token, hashkey } = body;
      const clientSecret = app.tigerGames.getClientApiKey();
      const hash = crypto.createHash('md5').update(`${clientSecret}${access_token}`).digest('hex');

      if (hash !== hashkey) {
        console.error('Invalid Signature');
        return reply.code(403).send({
          fundtransferresponse: {
            status: {
              status: 'INVALID SIGNATURE',
              code: 403,
              message: 'Invalid Signature',
            },
            code: 403,
            message: 'Forbidden',
          },
        });
      }

      //@ts-ignore
      const { access_token, hashkey } = body;
      const clientSecret = app.tigerGames.getClientApiKey();
      const hash = crypto.createHash('md5').update(`${clientSecret}${access_token}`).digest('hex');

      if (hash !== hashkey) {
        console.error('Invalid Signature');
        return reply.code(403).send({
          fundtransferresponse: {
            status: {
              status: 'INVALID SIGNATURE',
              code: 403,
              message: 'Invalid Signature',
            },
            code: 403,
            message: 'Forbidden',
          },
        });
      }

      //@ts-ignore
      const { access_token, hashkey } = body;
      const clientSecret = app.tigerGames.getClientApiKey();
      const hash = crypto.createHash('md5').update(`${clientSecret}${access_token}`).digest('hex');

      if (hash !== hashkey) {
        console.error('Invalid Signature');
        return reply.code(403).send({
          fundtransferresponse: {
            status: {
              status: 'INVALID SIGNATURE',
              code: 403,
              message: 'Invalid Signature',
            },
            code: 403,
            message: 'Forbidden',
          },
        });
      }

      //@ts-ignore
      const { access_token, hashkey } = body;
      const clientSecret = app.tigerGames.getClientApiKey();
      const hash = crypto.createHash('md5').update(`${clientSecret}${access_token}`).digest('hex');

      if (hash !== hashkey) {
        console.error('Invalid Signature');
        return reply.code(403).send({
          fundtransferresponse: {
            status: {
              status: 'INVALID SIGNATURE',
              code: 403,
              message: 'Invalid Signature',
            },
            code: 403,
            message: 'Forbidden',
          },
        });
      }

      //@ts-ignore
      // const { playerdetailsrequest } = body;

      const response = await app.tigerGames.processPlay(body);
      const clientPlayerId = (body as any).fundtransferrequest.playerinfo.client_player_id;
      const [userId, walletCurrencyCode, gameCurrencyCode] = clientPlayerId.split('_');
      console.log('tigergames response', response);

      if (response.status === 100) {
        return reply.code(200).send({
          fundtransferresponse: {
            status: {
              code: 402,
              status: 'INSUFFICIENT_BALANCE',
              message: 'player exceed wallet points',
            },
            code: 402,
            message: 'player exceed wallet points',
            balance: parseFloat((response.balance / 100).toFixed(2)) || 0,
            currencycode: gameCurrencyCode,
          },
        });
      }

      if (response.status === 400 || response.status === 500) {
        const isRoundNotFound =
          response.body.description?.includes('Bet transaction was not registered') ||
          response.body.description?.includes('Original transaction was not found');

        const isDuplicateTransaction = response.body.description?.includes(
          'Duplicate transaction detected',
        );

        const code = isRoundNotFound || isDuplicateTransaction ? 402 : response.body.code || 400;
        const status = isRoundNotFound
          ? 'ROUND_NOT_FOUND'
          : isDuplicateTransaction
            ? 'DUPLICATE_TRANSACTION'
            : response.body.code || 'BAD_REQUEST';

        return reply.code(200).send({
          fundtransferresponse: {
            status: {
              ...response.body,
              code,
              status,
              message: response.body.message || 'player exceed wallet points',
              description: '',
            },
            balance: parseFloat((response.balance / 100).toFixed(2)) || 0,
            code,
            currencycode: gameCurrencyCode,
          },
        });
      }

      console.log('tigergames response', {
        fundtransferresponse: {
          status: {
            code: 200,
            status: 'SUCCESS',
            message: 'Transaction successful.',
          },
          balance: parseFloat((response.balance / 100).toFixed(2)) || 0,
          currencycode: gameCurrencyCode,
        },
      });

      reply.code(200).send({
        fundtransferresponse: {
          status: {
            code: 200,
            status: 'SUCCESS',
            message: 'Transaction successful.',
          },
          balance: parseFloat((response.balance / 100).toFixed(2)) || 0,
          currencycode: gameCurrencyCode,
        },
      });
    },
  );

  app.post('/inquiry', async (request, reply) => {
    if (!app.tigerGames) {
      return reply.code(503).send({ message: 'Service Unavailable', code: 503 });
    }
    const body = request.body;
    console.log('/tigergames/inquiry', JSON.stringify(body, null, 2));
    //@ts-ignore
    const { access_token, hashkey } = body;
    const clientSecret = app.tigerGames.getClientApiKey();
    const hash = crypto.createHash('md5').update(`${clientSecret}${access_token}`).digest('hex');

    if (hash !== hashkey) {
      return reply
        .code(403)
        .send({ code: 403, message: 'Forbidden', description: 'Invalid Signature' });
    }

    const response = await app.tigerGames.processInjury(body);
    console.log('tigergames response', response);
    reply.code(200).send(response);
  });

  app.get('/test', async (request, reply) => {
    reply.code(200).send({ status: { code: 200, status: 'success', message: 'ok' } });
  });
};
