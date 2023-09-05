import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { FastifyInstance } from 'fastify';

import { RedisComponent } from './components/common/redis';
import { VykingComponent } from './components/vyking';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  vyking?: VykingComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  savvixPay?: SavvixPayComponent;
  oddin?: OddinComponent;
};
