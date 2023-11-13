import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { FastifyInstance } from 'fastify';

import { BitgoComponent } from './components/bitgo/bitgo.component';
import { RedisComponent } from './components/common/redis';
import { VykingComponent } from './components/vyking';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  vyking?: VykingComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  savvixPay?: SavvixPayComponent;
  oddin?: OddinComponent;
  bitgo?: BitgoComponent;
};
