import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { FastifyInstance } from 'fastify';

import { BitgoComponent } from './components/bitgo/bitgo.component';
import { RedisComponent } from './components/common/redis';
import { SoftswissComponent } from './components/softswiss';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  softswiss?: SoftswissComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  payKassma?: PaykassmaComponent;
  savvixPay?: SavvixPayComponent;
  oddin?: OddinComponent;
  bitgo?: BitgoComponent;
};
