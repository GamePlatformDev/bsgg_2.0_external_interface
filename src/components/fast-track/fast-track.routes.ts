import { AppServer } from '@bsgg/app.types';
import { FastTrackComponent } from '@bsgg/components/fast-track/fast-track.component';
import {
  bonusCreditFundsSchema,
  bonusCreditSchema,
  bonusListSchema,
  reconciliationSchema,
  updateConsentsSchema,
  userBlocksSchema,
  userConsentsSchema,
  userDetailsSchema,
} from '@bsgg/components/fast-track/fast-track.schema';
import {
  BonusCredit,
  BonusCreditFunds,
  ReconciliationField,
  UserConsent,
} from '@bsgg/components/fast-track/fast-track-types';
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

        return reply.code(200).send(blocks);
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

        return reply.code(200).send(consents);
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

  // Reconciliation Route
  app.post<{ Body: { field: ReconciliationField } }>(
    '/reconciliation',
    {
      schema: reconciliationSchema,
      preHandler,
    },
    async (request, reply) => {
      const { field } = request.body;

      try {
        const result = await (app.fastTrack as FastTrackComponent).getReconciliation(field);

        // If there's an error in the response, send it with 200 status as per requirements
        if (result.error) {
          return reply.code(200).send({
            error: result.error,
          });
        }

        return reply.code(200).send({
          users: result.users,
          timestamp: result.timestamp,
        });
      } catch (error) {
        app.log.error(error, `Error in reconciliation for field ${field}`);

        // For unknown fields, return 501 as per requirements
        if ((error as Error).message?.includes('Unknown field')) {
          return reply.code(501).send({
            error: 'Not implemented - unknown field',
          });
        }

        // For other errors, return 200 with error message as per requirements
        return reply.code(200).send({
          error: 'Internal processing error',
        });
      }
    },
  );

  // Bonus Credit Route
  app.post<{ Body: BonusCredit }>(
    '/bonus/credit',
    {
      schema: bonusCreditSchema,
      preHandler,
    },
    async (request, reply) => {
      try {
        const success = await (app.fastTrack as FastTrackComponent).creditBonus(request.body);
        return reply.code(200).send({ success });
      } catch (error) {
        app.log.error(error, `Error crediting bonus for user ${request.body.user_id}`);
        return reply.code(400).send({ error: 'Error crediting bonus' });
      }
    },
  );

  // Bonus Credit Funds Route
  app.post<{ Body: BonusCreditFunds }>(
    '/bonus/credit/funds',
    {
      schema: bonusCreditFundsSchema,
      preHandler,
    },
    async (request, reply) => {
      try {
        const success = await (app.fastTrack as FastTrackComponent).creditBonusFunds(request.body);
        return reply.code(200).send({ success });
      } catch (error) {
        app.log.error(error, `Error crediting bonus funds for user ${request.body.user_id}`);
        return reply.code(400).send({ error: 'Error crediting bonus funds' });
      }
    },
  );

  // Bonus List Route
  app.get(
    '/bonus/list',
    {
      schema: bonusListSchema,
      preHandler,
    },
    async (request, reply) => {
      try {
        const bonusList = await (app.fastTrack as FastTrackComponent).getBonusList();
        return reply.code(200).send(bonusList);
      } catch (error) {
        app.log.error(error, 'Error fetching bonus list');
        return reply.code(400).send({ error: 'Error fetching bonus list' });
      }
    },
  );
};
