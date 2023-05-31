import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { FastifyInstance } from 'fastify';
import { RedisComponent } from './components/common/redis';
import { VykingComponent } from './components/vyking';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  vyking?: VykingComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
};
