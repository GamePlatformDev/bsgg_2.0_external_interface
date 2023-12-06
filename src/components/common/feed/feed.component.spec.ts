import { FeedComponent } from '@bsgg/components/common/feed/feed.component';
import { MockRabbitMQComponent, RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { BETSWAP_FEED } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { FeedEvent } from './feed.types';

jest.mock('../../../config/logger');

const mockRabbitMQ = new MockRabbitMQComponent();

const deps: [RabbitmqComponent] = [mockRabbitMQ as unknown as RabbitmqComponent];

describe('Feed Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should be a constructor', () => {
      const component = new FeedComponent(...deps);
      expect(component).toBeInstanceOf(FeedComponent);
    });

    it('should create logger', () => {
      new FeedComponent(...deps);
      expect(Logger).toHaveBeenCalledOnce();
    });
  });

  describe('init', () => {
    it('should setup feed queue', async () => {
      const component = new FeedComponent(...deps);
      await component.init();
      expect(mockRabbitMQ.setup).toHaveBeenCalledOnce();
      expect(mockRabbitMQ.setup).toHaveBeenCalledWith(BETSWAP_FEED);
    });

    it('should consume feed queue', async () => {
      const component = new FeedComponent(...deps);
      await component.init();
      expect(mockRabbitMQ.consume).toHaveBeenCalledOnce();
      expect(mockRabbitMQ.consume).toHaveBeenCalledWith(BETSWAP_FEED, expect.any(Function));
    });
  });

  describe('subscribe', () => {
    it('should call handler when event received', async () => {
      // arrange
      const component = new FeedComponent(...deps);
      await component.init();
      const handler = jest.fn().mockReturnValue(Promise.resolve());
      // act
      component.subscribe(FeedEvent.BetMatched, handler);
      await mockRabbitMQ.mockReceive(BETSWAP_FEED.queue, {
        id: '123',
        origin: 'backoffice',
        type: FeedEvent.BetMatched,
        data: { mock: true },
      });
      // assert
      expect(handler).toHaveBeenCalledOnce();
      expect(handler).toHaveBeenCalledWith({ mock: true });
    });

    it('should not call handler when other event received', async () => {
      // arrange
      const component = new FeedComponent(...deps);
      await component.init();
      const handler = jest.fn().mockReturnValue(Promise.resolve());
      // act
      component.subscribe(FeedEvent.BetMatched, handler);
      await mockRabbitMQ.mockReceive(BETSWAP_FEED.queue, {
        id: '123',
        origin: 'backoffice',
        type: FeedEvent.BetPlaced,
        data: { mock: true },
      });
      // assert
      expect(handler).not.toHaveBeenCalled();
    });

    it("should not call handler when event's origin is external", async () => {
      // arrange
      const component = new FeedComponent(...deps);
      await component.init();
      const handler = jest.fn().mockReturnValue(Promise.resolve());
      // act
      component.subscribe(FeedEvent.BetMatched, handler);
      await mockRabbitMQ.mockReceive(BETSWAP_FEED.queue, {
        id: '123',
        origin: 'external',
        type: FeedEvent.BetMatched,
        data: { mock: true },
      });
      // assert
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('send', () => {
    it('should send message', async () => {
      const component = new FeedComponent(...deps);
      await component.send(FeedEvent.BetPlaced, { mock: true });
      expect(mockRabbitMQ.publish).toHaveBeenCalledOnce();
      expect(mockRabbitMQ.publish).toHaveBeenCalledWith(
        BETSWAP_FEED.exchange,
        BETSWAP_FEED.routingKey,
        { type: FeedEvent.BetPlaced, origin: 'external', data: { mock: true } },
      );
    });
  });
});
