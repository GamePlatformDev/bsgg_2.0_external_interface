import { AstroPayComponent } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { BitgoComponent } from '@bsgg/components/bitgo';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import { PayazaComponent } from '@bsgg/components/payaza';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import { SavvixPayComponent } from '@bsgg/components/savvix-pay';
import { FastifyInstance } from 'fastify';

import { BitbloxComponent } from './components/bitblox';
import { RedisComponent } from './components/common/redis';
import { SoftswissComponent } from './components/softswiss';
import { PittbossComponent } from '@bsgg/components/pittboss';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  softswiss?: SoftswissComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  payKassma?: PaykassmaComponent;
  payaza?: PayazaComponent;
  savvixPay?: SavvixPayComponent;
  oddin?: OddinComponent;
  bitgo?: BitgoComponent;
  pittboss?: PittbossComponent;
  bitblox?: BitbloxComponent;
};
