import { AppServer } from '@bsgg/app.types';
import { AffilkaComponent } from '@bsgg/components/affilka';
import { AstroPayComponent, AstroPayRouter } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { BitgoComponent, BitgoRouter } from '@bsgg/components/bitgo';
import { FeedComponent } from '@bsgg/components/common/feed';
import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { RedisComponent } from '@bsgg/components/common/redis';
import { RpcComponent } from '@bsgg/components/common/rpc';
import { CurrencyExchangeComponent } from '@bsgg/components/currency-exchange/currency-exchange.component';
import { OddinComponent } from '@bsgg/components/oddin/oddin.component';
import { OddinRouter } from '@bsgg/components/oddin/oddin.routes';
import { PayazaComponent, PayazaRouter } from '@bsgg/components/payaza';
import PaykassmaComponent from '@bsgg/components/paykassma/paykassma.component';
import { PaykassmaRouter } from '@bsgg/components/paykassma/paykassma.routes';
import { SavvixPayComponent, SavvixPayRouter } from '@bsgg/components/savvix-pay';
import { PittbossRouter } from '@bsgg/components/pittboss/pittboss.routes';
import { SoftswissComponent, SoftswissRouter } from '@bsgg/components/softswiss';
import config, { rmqChannelOptions, rmqConnectionOptions } from '@bsgg/config';
import { bitgoConfig } from '@bsgg/config/bitgo';
import { Logger } from '@bsgg/lib/logger';
import Fastify from 'fastify';
import fastifyRawBody from 'fastify-raw-body';
import { RedisOptions } from 'ioredis';

import { redisConnectionOptions } from './config/redis';
import { BitbloxComponent, BitbloxRouter } from './components/bitblox';
import { PittbossComponent } from '@bsgg/components/pittboss';

export default class App {
  private readonly server: AppServer;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly betswap: BetswapComponent;
  private readonly feed: FeedComponent;
  private readonly rpc: RpcComponent;
  private readonly softswiss: SoftswissComponent;
  private readonly astroPay: AstroPayComponent;
  private readonly payaza: PayazaComponent;
  private readonly savvixPay: SavvixPayComponent;
  private readonly payKassma: PaykassmaComponent;
  private readonly oddin: OddinComponent;
  private readonly affilka: AffilkaComponent;
  private readonly currencyExchange: CurrencyExchangeComponent;
  private readonly logger: Logger;
  private readonly redis: RedisComponent;
  private readonly bitgo: BitgoComponent;
  private readonly bitblox: BitbloxComponent;
  private readonly pittboss: PittbossComponent;

  private oddinWhitelistedUrls = config.get('oddin.whitelistedUrls').split(',');
  private oddinApiKey = config.get('oddin.apiKey');

  constructor() {
    this.server = Fastify({
      logger: true,
      trustProxy: true,
    }) as AppServer;
    this.logger = new Logger('App');
    this.rabbitmq = new RabbitmqComponent();
    this.redis = new RedisComponent(redisConnectionOptions as RedisOptions);
    this.betswap = new BetswapComponent(this.rabbitmq);
    this.feed = new FeedComponent(this.rabbitmq);
    this.rpc = new RpcComponent(this.rabbitmq);
    this.softswiss = new SoftswissComponent(
      { secretKey: config.get('softswiss.secretKey'), cmsToken: config.get('softswiss.cmsToken') },
      this.betswap,
      this.rpc,
    );
    this.astroPay = new AstroPayComponent(this.rabbitmq);
    this.payaza = new PayazaComponent(this.rabbitmq);
    this.savvixPay = new SavvixPayComponent(this.rabbitmq);
    this.payKassma = new PaykassmaComponent(this.rabbitmq);
    this.oddin = new OddinComponent(this.rabbitmq);
    this.affilka = new AffilkaComponent(this.rabbitmq);
    this.currencyExchange = new CurrencyExchangeComponent(this.rabbitmq, this.redis);
    this.bitgo = new BitgoComponent(
      this.betswap,
      this.rpc,
      this.currencyExchange,
      this.redis,
      bitgoConfig,
    );
    this.bitblox = new BitbloxComponent(this.rabbitmq, this.betswap);
    this.bitgo = new BitgoComponent(this.betswap, this.rpc, this.currencyExchange, bitgoConfig);
    this.pittboss = new PittbossComponent(this.rabbitmq);

    this.server.addHook('onRequest', (request, reply, done) => {
      if (request.url.startsWith('/oddin')) {
        if (
          this.oddinWhitelistedUrls.includes(request.ip) &&
          request.headers['x-api-key'] === this.oddinApiKey
        ) {
          done();
          return;
        } else {
          this.logger.warn('Forbidden call to oddin');
          reply.code(403);
          done(new Error('Forbidden'));
          return;
        }
      }
      done();
    });

    this.server.addHook('onSend', function (request, reply, payload, next) {
      console.log(
        `Request: ${request.url}\n${JSON.stringify(request.body)}\nHeaders: ${JSON.stringify(
          request.headers,
        )}`,
      );
      console.log(`Response: ${payload}`);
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
    this.server.decorate('betswap', this.betswap);
    this.server.decorate('astroPay', this.astroPay);
    this.server.decorate('savvixPay', this.savvixPay);
    this.server.decorate('payKassma', this.payKassma);
    this.server.decorate('oddin', this.oddin);
    this.server.decorate('affilka', this.affilka);
    this.server.decorate('currencyExchange', this.currencyExchange);
    this.server.decorate('bitgo', this.bitgo);
    this.server.decorate('payaza', this.payaza);
    this.server.decorate('bitblox', this.bitblox);
    this.server.decorate('pittboss', this.pittboss);
  }

  private async registerRouters() {
    this.logger.info('Registering routers');
    this.server.register(SoftswissRouter, { prefix: '/softswiss' });
    this.server.register(AstroPayRouter, { prefix: '/astro-pay' });
    this.server.register(SavvixPayRouter, { prefix: '/savvix-pay' });
    this.server.register(PaykassmaRouter, { prefix: '/paykassma' });
    this.server.register(OddinRouter, { prefix: '/oddin' });
    this.server.register(BitgoRouter, { prefix: '/bitgo' });
    this.server.register(PayazaRouter, { prefix: '/payaza' });
    this.server.register(BitbloxRouter, { prefix: '/bitblox' });
    this.server.register(PittbossRouter, { prefix: '/pittboss' });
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
    await this.astroPay.init();
    await this.savvixPay.init();
    await this.payKassma.init();
    await this.oddin.init();
    await this.affilka.init();
    await this.currencyExchange.init();
    await this.bitgo.init();
    await this.payaza.init();
    await this.bitblox.init();
    await this.pittboss.init();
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
  }
}
