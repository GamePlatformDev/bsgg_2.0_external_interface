import { AppServer } from '@bsgg/app.types';
import { AffilkaComponent } from '@bsgg/components/affilka';
import { AstropayComponent, AstropayRouter } from '@bsgg/components/astropay';
// import AuthorizationComponent from '@bsgg/components/authorization/authorization.component';
// import { AuthorizationRouter } from '@bsgg/components/authorization/authorization.routes';
import { BetapayComponent, BetapayRouter } from '@bsgg/components/betapay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { BitgoComponent, BitgoRouter } from '@bsgg/components/bitgo';
import { FeedComponent } from '@bsgg/components/common/feed';
import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { RedisComponent } from '@bsgg/components/common/redis';
import { RpcComponent } from '@bsgg/components/common/rpc';
import { ContiantComponent, ContiantRouter } from '@bsgg/components/contiant';
import { CurrencyComponent } from '@bsgg/components/currency';
import { FastTrackComponent } from '@bsgg/components/fast-track/fast-track.component';
import { FastTrackRouter } from '@bsgg/components/fast-track/fast-track.routes';
import { FingerprintComponent } from '@bsgg/components/fingerprint';
import { GR8Component, GR8Router } from '@bsgg/components/gr8';
import { InstagramComponent } from '@bsgg/components/instagram';
import { InterkassaComponent, InterkassaRouter } from '@bsgg/components/interkassa';
import { KYCComponent } from '@bsgg/components/kyc/kyc.component';
import { KYCRouter } from '@bsgg/components/kyc/kyc.routes';
import { MandatoComponent, MandatoRouter } from '@bsgg/components/mandato';
import { Mid88Component, Mid88Router } from '@bsgg/components/mid88';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import { OddinRouter } from '@bsgg/components/oddin/oddin.routes';
import { PayazaComponent, PayazaRouter } from '@bsgg/components/payaza';
import { PaycosComponent, PaycosRouter } from '@bsgg/components/paycos';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import { PaykassmaRouter } from '@bsgg/components/paykassma/paykassma.routes';
import { PittbossComponent } from '@bsgg/components/pittboss';
import { PittbossRouter } from '@bsgg/components/pittboss/pittboss.routes';
import { SoftswissComponent, SoftswissRouter } from '@bsgg/components/softswiss';
import { TigerGamesComponent, TigerGamesRouter } from '@bsgg/components/tigergames';
import { TranslationsComponent } from '@bsgg/components/translations';
import { TwitterComponent } from '@bsgg/components/twitter';
import { VpayComponent, VpayRouter } from '@bsgg/components/vpay';
import config, { rmqChannelOptions, rmqConnectionOptions } from '@bsgg/config';
import { astropayConfig } from '@bsgg/config/astropay';
import { bitgoConfig } from '@bsgg/config/bitgo';
import { Logger } from '@bsgg/lib/logger';
import { fastifySentry } from '@immobiliarelabs/fastify-sentry';
import Fastify from 'fastify';
import fastifyRawBody from 'fastify-raw-body';
import { RedisOptions } from 'ioredis';

import { AleaGamesComponent, AleaGamesRouter } from './components/aleagames';
import { BitbloxComponent, BitbloxRouter } from './components/bitblox';
import { redisConnectionOptions } from './config/redis';

export default class App {
  private readonly server: AppServer;
  public environment: string;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly betswap: BetswapComponent;
  private readonly feed: FeedComponent;
  private readonly rpc: RpcComponent;
  private readonly sentryDsn: string;
  private readonly currency: CurrencyComponent;
  private readonly softswiss: SoftswissComponent;
  private readonly tigerGames: TigerGamesComponent;
  private readonly aleaGames: AleaGamesComponent;
  private readonly astropay: AstropayComponent;
  private readonly payaza: PayazaComponent;
  private readonly payKassma: PaykassmaComponent;
  private readonly oddin: OddinComponent;
  private readonly affilka: AffilkaComponent;
  private readonly logger: Logger;
  private readonly redis: RedisComponent;
  private readonly bitgo: BitgoComponent;
  private readonly pittboss: PittbossComponent;
  private readonly bitblox: BitbloxComponent;
  private readonly paycos: PaycosComponent;
  private readonly betapay: BetapayComponent;
  private readonly interkassa: InterkassaComponent;
  private readonly mid88: Mid88Component;
  private readonly twitter: TwitterComponent;
  private readonly instagram: InstagramComponent;
  // private readonly authorization: AuthorizationComponent;
  private readonly gr8: GR8Component;
  private readonly fingerprint: FingerprintComponent;
  private readonly kyc: KYCComponent;
  private readonly vpay: VpayComponent;
  private readonly mandato: MandatoComponent;
  private readonly fastTrack: FastTrackComponent;
  private readonly contiant: ContiantComponent;
  private readonly translations: TranslationsComponent;

  constructor() {
    this.server = Fastify({
      logger: false,
      trustProxy: true,
      maxParamLength: 200,
    }) as AppServer;
    this.logger = new Logger('App');
    this.environment = config.get('env');
    this.rabbitmq = new RabbitmqComponent();
    this.redis = new RedisComponent(redisConnectionOptions as RedisOptions);
    this.betswap = new BetswapComponent(this.rabbitmq);
    this.feed = new FeedComponent(this.rabbitmq);
    this.rpc = new RpcComponent(this.rabbitmq);
    this.sentryDsn = config.get('sentry');
    this.currency = new CurrencyComponent(this.rpc, this.feed, this.redis, config.get('currency'));
    this.softswiss = new SoftswissComponent(config.get('softswiss'), this.betswap, this.rpc);
    this.tigerGames = new TigerGamesComponent(
      config.get('tigerGames'),
      this.betswap,
      this.rpc,
      this.redis,
    );
    this.aleaGames = new AleaGamesComponent(
      config.get('aleaGames'),
      this.betswap,
      this.rpc,
      this.redis,
    );
    this.astropay = new AstropayComponent(this.rpc, this.betswap, astropayConfig);
    this.payaza = new PayazaComponent(this.rpc, this.betswap);
    this.payKassma = new PaykassmaComponent(this.rabbitmq);
    this.oddin = new OddinComponent(this.betswap, this.rpc, config.get('oddin'));
    this.affilka = new AffilkaComponent(this.rpc);
    this.bitgo = new BitgoComponent(this.betswap, this.rpc, this.currency, this.redis, bitgoConfig);
    this.pittboss = new PittbossComponent(this.rabbitmq);
    this.bitblox = new BitbloxComponent(this.rpc, this.betswap);
    this.twitter = new TwitterComponent(this.rpc, this.redis, config.get('twitter'));
    this.instagram = new InstagramComponent(this.rpc, this.redis, config.get('instagram'));
    this.paycos = new PaycosComponent(this.rpc, this.betswap);
    this.betapay = new BetapayComponent(this.rpc, this.betswap);
    this.interkassa = new InterkassaComponent(this.rpc, this.betswap, config.get('interkassa'));
    this.mid88 = new Mid88Component(this.rpc, this.betswap);
    this.vpay = new VpayComponent(this.rpc, this.betswap);
    // this.authorization = new AuthorizationComponent(this.rabbitmq);
    this.gr8 = new GR8Component(this.rpc, this.betswap, {});
    this.fingerprint = new FingerprintComponent(this.rpc, config.get('fingerprint'));
    this.kyc = new KYCComponent(this.rabbitmq, this.rpc);
    this.mandato = new MandatoComponent(this.rpc, this.betswap);
    this.fastTrack = new FastTrackComponent(this.rabbitmq);
    this.contiant = new ContiantComponent(this.rpc, this.betswap);
    this.translations = new TranslationsComponent(
      this.rpc,
      this.betswap,
      config.get('translations'),
    );

    this.server.addHook('onRequest', async (request, reply) => {
      this.logger.info(`Incoming request: ${request.method} ${request.url}`);
      this.logger.info(`Headers: ${JSON.stringify(request.headers)}`);
      this.logger.info(`Body: ${JSON.stringify(request.body)}`);
    });

    this.server.addHook('onError', async (request, reply, error) => {
      this.logger.error(`Error in request ${request.method} ${request.url} - ${error.message}`);
    });

    this.server.addHook('onSend', (request, reply, payload, next) => {
      this.logger.info(`[${request.method}] ${request.url} ${reply.statusCode}`);
      next();
    });
  }

  async init() {
    await this.registerComponents();
    await this.initComponents();
    await this.registerMiddlewares();
    await this.registerRouters();
  }

  async listen(port: number) {
    await this.server.listen({ port, host: '0.0.0.0' });
    this.logger.info(`Server is listening on port ${port}`);
  }

  private async registerComponents() {
    this.logger.info(`Registering components`);
    this.server.decorate('redis', this.redis);
    this.server.decorate('softswiss', this.softswiss);
    this.server.decorate('tigerGames', this.tigerGames);
    this.server.decorate('aleaGames', this.aleaGames);
    this.server.decorate('betswap', this.betswap);
    this.server.decorate('astropay', this.astropay);
    this.server.decorate('payKassma', this.payKassma);
    this.server.decorate('oddin', this.oddin);
    this.server.decorate('affilka', this.affilka);
    this.server.decorate('bitgo', this.bitgo);
    this.server.decorate('payaza', this.payaza);
    this.server.decorate('pittboss', this.pittboss);
    this.server.decorate('bitblox', this.bitblox);
    this.server.decorate('paycos', this.paycos);
    this.server.decorate('betapay', this.betapay);
    this.server.decorate('interkassa', this.interkassa);
    this.server.decorate('mid88', this.mid88);
    this.server.decorate('vpay', this.vpay);
    // this.server.decorate('authorization', this.authorization);
    this.server.decorate('gr8', this.gr8);
    this.server.decorate('kyc', this.kyc);
    this.server.decorate('mandato', this.mandato);
    this.server.decorate('fastTrack', this.fastTrack);
    this.server.decorate('contiant', this.contiant);
    this.server.decorate('translations', this.translations);
  }

  private async registerRouters() {
    this.logger.info('Registering routers');
    this.server.register(SoftswissRouter, { prefix: '/softswiss' });
    this.server.register(TigerGamesRouter, { prefix: '/tigergames' });
    this.server.register(AleaGamesRouter, { prefix: '/aleagames' });
    this.server.register(AstropayRouter, { prefix: '/astropay' });
    this.server.register(PaykassmaRouter, { prefix: '/paykassma' });
    this.server.register(OddinRouter, { prefix: '/oddin' });
    this.server.register(BitgoRouter, { prefix: '/bitgo' });
    this.server.register(PayazaRouter, { prefix: '/payaza' });
    this.server.register(PittbossRouter, { prefix: '/pittboss' });
    this.server.register(BitbloxRouter, { prefix: '/bitblox' });
    this.server.register(PaycosRouter, { prefix: '/paycos' });
    this.server.register(BetapayRouter, { prefix: '/betapay' });
    this.server.register(InterkassaRouter, { prefix: '/interkassa' });
    this.server.register(Mid88Router, { prefix: '/mid88' });
    this.server.register(VpayRouter, { prefix: '/vpay' });
    // this.server.register(AuthorizationRouter, { prefix: '/auth' });
    this.server.register(GR8Router, { prefix: '/gr8' });
    this.server.register(KYCRouter, { prefix: '/kyc' });
    this.server.register(MandatoRouter, { prefix: '/mandato' });
    this.server.register(FastTrackRouter, { prefix: '/fast-track' });
    this.server.register(ContiantRouter, { prefix: '/contiant' });
    this.server.get('/health', (req, reply) => {
      reply.send({ alive: true });
    });
  }

  private async initComponents() {
    this.logger.info('Initializing components');
    await this.rabbitmq.connect(rmqConnectionOptions, rmqChannelOptions);
    await this.redis.connect();
    await this.betswap.init();
    await this.feed.init();
    await this.rpc.init();
    await this.payKassma.init();
    await this.currency.init();
    await this.bitgo.init();
    await this.payaza.init();
    await this.bitblox.init();
    await this.pittboss.init();
    await this.paycos.init();
    await this.betapay.init();
    await this.interkassa.init();
    await this.mid88.init();
    await this.vpay.init();
    // await this.authorization.init();
    await this.gr8.init();
    await this.kyc.init();
    await this.mandato.init();
    await this.fastTrack.init();
    await this.contiant.init();
    await this.translations.init();
  }

  /**
   * This method registeres global middlewares
   * IMPORTANT! Do not use it for local component-specific middlewares
   * @private
   */
  private async registerMiddlewares() {
    this.server.register(fastifyRawBody, {
      field: 'rawBody',
      global: true,
      runFirst: true,
      encoding: false,
    });

    this.server.register(fastifySentry, {
      dsn: this.sentryDsn,
      environment: this.environment,
      release: '0.0.1',
      sampleRate: 1,
      tracesSampleRate: 1,
    });
  }
}
