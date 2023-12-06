import { FeedEvent, FeedEventHandler } from './feed.types';

export interface FeedComponentInterface {
  init(): Promise<void>;

  subscribe(event: FeedEvent, handler: FeedEventHandler): void;

  send(event: FeedEvent, data: unknown): Promise<void>;
}
