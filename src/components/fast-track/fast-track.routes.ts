import { AppServer } from '@bsgg/app.types';
import { FastTrackComponent } from '@bsgg/components/fast-track/fast-track.component';
import {
  updateConsentsSchema,
  userBlocksSchema,
  userConsentsSchema,
  userDetailsSchema,
} from '@bsgg/components/fast-track/fast-track.schema';
import { UserConsent } from '@bsgg/components/fast-track/fast-track-types';
import config from '@bsgg/config';
import { FastifyPluginAsync } from 'fastify';

const FAST_TRACK_API_KEY = config.get('fastTrack.apiKey');

const preHandler = async (request, reply) => {
  const apiKey = request.headers['x-api-key'];
  if (!apiKey || apiKey !== FAST_TRACK_API_KEY) {
    reply.code(401).send({ error: 'Unauthorized' });
    return;
  }

  reply.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  reply.header('Pragma', 'no-cache');
  reply.header('Expires', '0');
  reply.header('Surrogate-Control', 'no-store');
};

export const FastTrackRouter: FastifyPluginAsync = async (app: AppServer, options) => {
  // User Details Route
  app.get<{ Params: { userid: string } }>(
    '/userdetails/:userid',
    {
      schema: userDetailsSchema,
      preHandler,
    },
    async (request, reply) => {
      const { userid } = request.params;

      try {
        const userDetails = await (app.fastTrack as FastTrackComponent).getUserDetails({
          userId: userid,
        });

        if (!userDetails) {
          return reply.code(404).send({ error: 'User not found' });
        }

        return reply.code(200).send(userDetails);
      } catch (error) {
        app.log.error(error, `Error fetching user details for user ${userid}`);
        return reply.code(500).send({ error: 'Internal Server Error' });
      }
    },
  );

  // User Blocks Route
  app.get<{ Params: { userid: string } }>(
    '/userblocks/:userid',
    {
      schema: userBlocksSchema,
      preHandler,
    },
    async (request, reply) => {
      const { userid } = request.params;

      try {
        const blocks = await (app.fastTrack as FastTrackComponent).getUserBlocks({
          userId: userid,
        });

        if (!blocks) {
          return reply.code(404).send({ error: 'User not found' });
        }

        return reply.code(200).send({ blocks });
      } catch (error) {
        app.log.error(error, `Error fetching user blocks for user ${userid}`);
        return reply.code(500).send({ error: 'Internal Server Error' });
      }
    },
  );

  // User Consents Routes
  app.get<{ Params: { userid: string } }>(
    '/userconsents/:userid',
    {
      schema: userConsentsSchema,
      preHandler,
    },
    async (request, reply) => {
      const { userid } = request.params;

      try {
        const consents = await (app.fastTrack as FastTrackComponent).getUserConsents({
          userId: userid,
        });

        return reply.code(200).send({ consents });
      } catch (error) {
        app.log.error(error, `Error fetching user consents for user ${userid}`);
        return reply.code(500).send({ error: 'Internal Server Error' });
      }
    },
  );

  app.post<{ Params: { userid: string }; Body: { consents: UserConsent[] } }>(
    '/userconsents/:userid',
    {
      schema: updateConsentsSchema,
      preHandler,
    },
    async (request, reply) => {
      const { userid } = request.params;
      const { consents } = request.body;

      try {
        const result = await (app.fastTrack as FastTrackComponent).updateUserConsents({
          userId: userid,
          consents,
        });

        return reply.code(200).send(result);
      } catch (error) {
        app.log.error(error, `Error updating user consents for user ${userid}`);
        return reply.code(500).send({ error: 'Internal Server Error' });
      }
    },
  );
};
