import { AstroPayComponent } from '@bsgg/components/astro-pay';
import AuthorizationComponent from '@bsgg/components/authorization/authorization.component';
import { BetapayComponent } from '@bsgg/components/betapay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { BitgoComponent } from '@bsgg/components/bitgo';
import { GR8Component } from '@bsgg/components/gr8';
import { InterkassaComponent } from '@bsgg/components/interkassa';
import { KYCComponent } from '@bsgg/components/kyc/kyc.component';
import { Mid88Component } from '@bsgg/components/mid88';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import { PayazaComponent } from '@bsgg/components/payaza';
import { PaycosComponent } from '@bsgg/components/paycos';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import { PittbossComponent } from '@bsgg/components/pittboss';
import { FastifyInstance } from 'fastify';

import { BitbloxComponent } from './components/bitblox';
import { RedisComponent } from './components/common/redis';
import { SoftswissComponent } from './components/softswiss';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  softswiss?: SoftswissComponent;
  betswap?: BetswapComponent;
  astroPay?: AstroPayComponent;
  payKassma?: PaykassmaComponent;
  payaza?: PayazaComponent;
  oddin?: OddinComponent;
  bitgo?: BitgoComponent;
  pittboss?: PittbossComponent;
  bitblox?: BitbloxComponent;
  paycos?: PaycosComponent;
  betapay?: BetapayComponent;
  interkassa?: InterkassaComponent;
  mid88?: Mid88Component;
  authorization?: AuthorizationComponent;
  gr8?: GR8Component;
  kyc?: KYCComponent;
};
