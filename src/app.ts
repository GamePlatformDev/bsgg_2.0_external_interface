import { AppServer } from '@bsgg/app.types';
import { AstroPayComponent, AstroPayRouter } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { RedisComponent } from '@bsgg/components/common/redis';
import { SavvixPayComponent, SavvixPayRouter } from '@bsgg/components/savvix-pay';
import { SoftswissComponent, SoftswissRouter } from '@bsgg/components/softswiss';
import { VykingComponent, VykingRouter } from '@bsgg/components/vyking';
import config, { rmqChannelOptions, rmqConnectionOptions } from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import Fastify from 'fastify';
import fastifyRawBody from 'fastify-raw-body';
import { RedisOptions } from 'ioredis';

import { redisConnectionOptions } from './config/redis';

export default class App {
  private readonly server: AppServer;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly betswap: BetswapComponent;
  private readonly vyking: VykingComponent;
  private readonly softswiss: SoftswissComponent;
  private readonly astroPay: AstroPayComponent;
  private readonly savvixPay: SavvixPayComponent;
  private readonly logger: Logger;
  private readonly redis: RedisComponent;

  constructor() {
    this.server = Fastify({ logger: true }) as AppServer;
    this.logger = new Logger('App');
    this.rabbitmq = new RabbitmqComponent();
    this.redis = new RedisComponent(redisConnectionOptions as RedisOptions);
    this.betswap = new BetswapComponent(this.rabbitmq);
    this.softswiss = new SoftswissComponent(
      { secretKey: config.get('softswiss.secretKey') },
      this.betswap,
      this.redis,
    );
    this.vyking = new VykingComponent(this.rabbitmq, this.redis);
    this.astroPay = new AstroPayComponent(this.rabbitmq);
    this.savvixPay = new SavvixPayComponent(this.rabbitmq);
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
    this.server.decorate('softswiss', this.softswiss);
    this.server.decorate('betswap', this.betswap);
    this.server.decorate('vyking', this.vyking);
    this.server.decorate('astroPay', this.astroPay);
    this.server.decorate('savvixPay', this.savvixPay);
    this.server.decorate('redis', this.redis);
  }

  private async registerRouters() {
    this.logger.info('Registering routers');
    this.server.register(SoftswissRouter, { prefix: '/adapter' });
    this.server.register(VykingRouter, { prefix: '/vyking' });
    this.server.register(AstroPayRouter, { prefix: '/astro-pay' });
    this.server.register(SavvixPayRouter, { prefix: '/savvix-pay' });
    this.server.get('/health', (req, reply) => {
      reply.send({ alive: true });
    });
  }

  private async initComponents() {
    this.logger.info('Initializing components');
    await this.rabbitmq.connect(rmqConnectionOptions, rmqChannelOptions);
    await this.betswap.init();
    await this.vyking.init();
    await this.astroPay.init();
    await this.savvixPay.init();
  }

  /**
   * This method registeres global middlewares
   * IMPORTANT! Do not use it for local component-specific middlewares
   * @private
   */
  private async registerMiddlewares() {
    this.server.register(fastifyRawBody, {
      field: 'rawBody',
      global: false,
      encoding: false,
    });
  }
}
