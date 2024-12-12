import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync } from 'fastify';

export const AleaGamesRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.get('/test', async (request, reply) => {
    reply.code(200).send({ status: { code: 200, status: 'success', message: 'ok' } });
  });

  app.get('/games', async (request, reply) => {
    const endpoint = 'https://customer-api.aleaplay.com/api/graphql';
    const headers = {
      Authorization: `Bearer eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJCZXRTd2FwR0ctMTYzXzE3MzI1Mjc4ODIiLCJpYXQiOjE3MzI1Mjc4ODIsImV4cCI6MjM2MzMyNzg4MiwiaXNHYXRld2F5Ijp0cnVlLCJkb21haW4iOiJodHRwOi8vZGV2ZXh0ZXJuYWwyMC5iZXRzd2FwLmdnIiwidHlwZSI6IlRFU1QiLCJ2ZXJzaW9uIjoidjIiLCJvcGVyYXRvciI6MTYzfQ.INamxARPix5cejFOU0OmoBdgC9EWohvEOH_bKzwE0RwpKYt9jcXx7kws6r76v5kfUzDbZt1k9nN7SefIauNVfA`,
      'Alea-CasinoId': '1734',
      'Content-Type': 'application/json',
      'Alea-EnvironmentId': '1085',
    };
    const query = {
      query: `{
          gamesAvailable(jurisdictionCode: "CAO", size:1) {
            page {
              number
              size
              totalPages
              totalElements
            }
            results {
              id
              name
              software {
                  id
                  name
              }
              type
              status
              genre
              jackpot
              freeSpinsCurrencies
              ratio
              rtp
              volatility
              minBet
              maxBet
              maxExposure
              maxWinMultiplier
              lines
              hitFrequency
              buyFeature
              releaseDate
              features
              assetsLink
              thumbnailLinks
              demoAvailable
            }
          }
      }`,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(query),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = (await response.json()) as any;
      console.log(data);
      // const games = data.data.gamesReady.results;

      reply.code(200).send({ status: { code: 200, status: 'success' }, data });
    } catch (error: any) {
      const errorMessage = error.message || 'An unknown error occurred';
      reply.code(500).send({ status: { code: 500, status: 'error', message: errorMessage } });
    }
  });
};
