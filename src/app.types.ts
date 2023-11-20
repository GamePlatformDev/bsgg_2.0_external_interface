import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { FastifyInstance } from 'fastify';

import { RedisComponent } from './components/common/redis';
import { SoftswissComponent } from './components/softswiss';
import { VykingComponent } from './components/vyking';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  softswiss?: SoftswissComponent;
  vyking?: VykingComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  savvixPay?: SavvixPayComponent;
};
