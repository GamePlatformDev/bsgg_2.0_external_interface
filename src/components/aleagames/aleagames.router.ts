import { AppServer } from '@bsgg/app.types';
import { FastifyPluginAsync } from 'fastify';

export const AleaGamesRouter: FastifyPluginAsync = async (app: AppServer) => {
  app.get('/test', async (request, reply) => {
    reply.code(200).send({ status: { code: 200, status: 'success', message: 'ok' } });
  });

  app.get('/games', async (request, reply) => {
    const endpoint = 'https://customer-api.aleaplay.com/api/graphql';
    const headers = {
      Authorization: `Bearer eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJCZXRTd2FwR0ctMTYzXzE3MzI1Mjc4MTgiLCJpYXQiOjE3MzI1Mjc4MTgsImV4cCI6MjM2MzMyNzgxOCwiaXNHYXRld2F5Ijp0cnVlLCJkb21haW4iOiJodHRwOi8vcHJlcHJvZGV4dGVybmFsMjAuYmV0c3dhcC5nZyIsInR5cGUiOiJURVNUIiwidmVyc2lvbiI6InYyIiwib3BlcmF0b3IiOjE2M30.3Ud96kf0ar9Dt_zPHQr9-vbOrkiLOJ_Xg3yByXM24saTQtr0ZOOxI58ibSvTwdguevxTZO87ICOq3fHdEkIPTw`,
      'Alea-CasinoId': '1734',
      'Content-Type': 'application/json',
      'Alea-EnvironmentId': '1084',
    };
    const query = {
      query: `{
        gamesReady(jurisdictionCode: "CAO", size: 10, page: 0) {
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
            rtp
            releaseDate
            features
            thumbnailLinks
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
      const games = data.data.gamesReady.results;

      reply.code(200).send({ status: { code: 200, status: 'success' }, games });
    } catch (error: any) {
      const errorMessage = error.message || 'An unknown error occurred';
      reply.code(500).send({ status: { code: 500, status: 'error', message: errorMessage } });
    }
  });
};
