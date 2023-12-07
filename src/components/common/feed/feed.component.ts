import { RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { Logger } from '@bsgg/lib/logger';
import { BETSWAP_FEED } from '@bsgg/constants/rabbitMq';
import { mapSeries } from 'async';

import { FeedComponentInterface } from './feed.component.interface';
import { FeedEvent, FeedEventHandler, FeedMessagePayload } from './feed.types';

export class FeedComponent implements FeedComponentInterface {
  private readonly rabbitmq: RabbitmqComponent;
  private readonly logger: Logger;

  private readonly subscribers: { [event: string]: FeedEventHandler[] } = {};

  constructor(rabbitmq: RabbitmqComponent) {
    this.rabbitmq = rabbitmq;
    this.logger = new Logger('Feed');
  }

  async init() {
    await this.rabbitmq.setup(BETSWAP_FEED);
    await this.rabbitmq.consume(BETSWAP_FEED, async (message) => {
      const { type, data, origin } = message.payload as FeedMessagePayload;
      if (origin === 'external') return;
      const handlers = this.subscribers[type];
      if (!handlers?.length) return;
      this.logger.info(`Feed: Incoming event ${type} from ${origin}`);
      await mapSeries(handlers, async (handler) => {
        await handler(data).catch((err) => {
          this.logger.warn(`Feed: Event ${type} handler error: ${err.message}`);
        });
      });
    });
    this.logger.info('Component is up and running');
  }

  subscribe(event: FeedEvent, handler: FeedEventHandler): void {
    this.subscribers[event] = (this.subscribers[event] ?? []).concat(handler);
  }

  async send(event: FeedEvent, data: unknown) {
    this.logger.info(`Feed: broadcasting event ${event}`);
    await this.rabbitmq.publish(BETSWAP_FEED.exchange, BETSWAP_FEED.routingKey, {
      origin: 'external',
      type: event,
      data,
    });
  }
}
