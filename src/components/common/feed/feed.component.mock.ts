import { FeedEvent, FeedEventHandler } from './feed.types';

export class MockFeedComponent {
  private handlers: { [event: string]: FeedEventHandler } = {};

  async mockReceive(event: FeedEvent, data: unknown) {
    const handler = this.handlers[event];
    if (!handler) return;
    await handler(data);
  }

  init = jest.fn();

  subscribe = jest.fn().mockImplementation((event: FeedEvent, handler: FeedEventHandler) => {
    this.handlers[event] = handler;
  });

  send = jest.fn();
}
