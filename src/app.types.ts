import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyInstance } from 'fastify';

export type AppServer = FastifyInstance & {
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
};
