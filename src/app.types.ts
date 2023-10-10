import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { FastifyInstance } from 'fastify';

import { RedisComponent } from './components/common/redis';
import { VykingComponent } from './components/vyking';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  vyking?: VykingComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  savvixPay?: SavvixPayComponent;
  payKassma?: PaykassmaComponent;
  oddin?: OddinComponent;
};
