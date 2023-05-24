import { AppServer } from '@bsgg/app.types';
import { AstroPayComponent, AstroPayRouter } from '@bsgg/components/astro-pay';
import { BetswapComponent } from '@bsgg/components/betswap';
import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import { VykingComponent, VykingRouter } from '@bsgg/components/vyking';
import { rmqChannelOptions, rmqConnectionOptions } from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import Fastify from 'fastify';

export default class App {
  private readonly server: AppServer;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly betswap: BetswapComponent;
  private readonly vyking: VykingComponent;
  private readonly astroPay: AstroPayComponent;
  private readonly logger: Logger;

  constructor() {
    this.server = Fastify({ logger: false }) as AppServer;
    this.logger = new Logger('App');
    this.rabbitmq = new RabbitmqComponent();
    this.betswap = new BetswapComponent(this.rabbitmq);
    this.vyking = new VykingComponent(this.rabbitmq);
    this.astroPay = new AstroPayComponent(this.rabbitmq);
  }

  async init() {
    await this.registerComponents();
    await this.initComponents();
    await this.registerRouters();
  }

  async listen(port: number) {
    await this.server.listen({ port, host: '0.0.0.0' });
    this.logger.info(`Server is listening on port ${port}`);
  }

  private async registerComponents() {
    this.logger.info(`Registering components`);
    this.server.decorate('betswap', this.betswap);
    this.server.decorate('vyking', this.vyking);
    this.server.decorate('astroPay', this.astroPay);
  }

  private async registerRouters() {
    this.logger.info('Registering routers');
    this.server.register(VykingRouter, { prefix: '/vyking' });
    this.server.register(AstroPayRouter, { prefix: '/astro-pay' });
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
  }
}
