import { AstroPayComponent } from '@bsgg/components/astro-pay';
import AuthorizationComponent from '@bsgg/components/authorization/authorization.component';
import { BetapayComponent } from '@bsgg/components/betapay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { BitgoComponent } from '@bsgg/components/bitgo';
import { FastTrackComponent } from '@bsgg/components/fast-track/fast-track.component';
import { GR8Component } from '@bsgg/components/gr8';
import { InterkassaComponent } from '@bsgg/components/interkassa';
import { KYCComponent } from '@bsgg/components/kyc/kyc.component';
import { MandatoComponent } from '@bsgg/components/mandato/mandato.component';
import { Mid88Component } from '@bsgg/components/mid88';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import { PayazaComponent } from '@bsgg/components/payaza';
import { PaycosComponent } from '@bsgg/components/paycos';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import { PittbossComponent } from '@bsgg/components/pittboss';
import { VpayComponent } from '@bsgg/components/vpay';
import { FastifyInstance } from 'fastify';

import { BitbloxComponent } from './components/bitblox';
import { RedisComponent } from './components/common/redis';
import { SoftswissComponent } from './components/softswiss';
import { TigerGamesComponent } from './components/tigergames';

export type AppServer = FastifyInstance & {
  redis?: RedisComponent;
  softswiss?: SoftswissComponent;
  tigerGames?: TigerGamesComponent;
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
  vpay?: VpayComponent;
  authorization?: AuthorizationComponent;
  gr8?: GR8Component;
  kyc?: KYCComponent;
  mandato?: MandatoComponent;
  fastTrack?: FastTrackComponent;

};
