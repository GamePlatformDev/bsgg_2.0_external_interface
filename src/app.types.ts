import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { FastifyInstance } from 'fastify';

import { AdapterComponent } from './components/adapter';
import { RedisComponent } from './components/common/redis';
import { VykingComponent } from './components/vyking';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  adapter?: AdapterComponent;
  vyking?: VykingComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  savvixPay?: SavvixPayComponent;
};
