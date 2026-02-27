import { Options } from 'amqplib';

import {
  ChannelOptions,
  ConnectionOptions,
  ConsumeHandler,
  ConsumeOptions,
  OutcomingMessage,
  SetupOptions,
} from './rabbitmq.types';

export interface RabbitmqComponentInterface {
  connect(options: ConnectionOptions, channelOptions: ChannelOptions): Promise<void>;
  disconnect(): Promise<void>;
  setup(options: SetupOptions): Promise<void>;
  consume(options: ConsumeOptions, handler: ConsumeHandler): Promise<void>;
  publish(
    exchange: string,
    routingKey: string,
    message: OutcomingMessage,
    options: Options.Publish,
  ): Promise<string>;
  rpc(setup: SetupOptions, payload: OutcomingMessage, replyTo: string): Promise<unknown>;
}
