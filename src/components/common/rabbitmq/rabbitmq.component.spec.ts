import { rmqChannelOptions, rmqConnectionOptions } from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import { Watcher } from '@bsgg/lib/watcher';
import { MockWatcher } from '@bsgg/lib/watcher/watcher.mock';
import amqplib from 'amqplib';

import { RabbitmqComponent } from './rabbitmq.component';

const mockWatcher = new MockWatcher();

jest.mock('amqplib');
jest.mock('../../../lib/logger');
jest.mock('../../../lib/watcher', () => ({
  __esModule: true,
  Watcher: jest.fn().mockImplementation(() => mockWatcher),
}));

jest.mock('uuid', () => ({
  v4: () => 'uuid-v4',
}));

describe('RabbitMQ Component', () => {
  describe('init', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should init', () => {
      const component = new RabbitmqComponent();
      expect(component).toBeDefined();
    });
    it('should create logger', () => {
      new RabbitmqComponent();
      expect(Logger).toHaveBeenCalled();
      expect(Logger).toHaveBeenCalledWith('RabbitMQ');
    });

    it('should create 5 sec watcher', () => {
      new RabbitmqComponent();
      expect(Watcher).toHaveBeenCalled();
      expect(Watcher).toHaveBeenCalledWith(5000);
    });
  });

  describe('connect', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockWatcher.mockClear();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (amqplib as any).clearMock();
    });

    it('should connect to broker', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      expect(amqplib.connect as jest.Mock).toHaveBeenCalled();
      expect(amqplib.connect as jest.Mock).toHaveBeenLastCalledWith(rmqConnectionOptions);
    });

    it('should start watcher', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      expect(mockWatcher.start).toHaveBeenCalledOnce();
    });

    it('should throw if connection already exists', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      let error: Error | undefined;
      try {
        await component.connect(rmqConnectionOptions, rmqChannelOptions);
      } catch (err) {
        error = err as Error;
      }
      expect(error).toBeDefined();
      expect(error?.message).toEqual('Connection already created');
    });

    it('should listen connection error and close events', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      expect(connection.once).toHaveBeenCalledTimes(2);
      expect(connection.once.mock.calls[0][0]).toEqual('error');
      expect(connection.once.mock.calls[1][0]).toEqual('close');
    });

    it('should create channel', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      expect(connection.createChannel).toHaveBeenCalledOnce();
    });

    it('should set channel prefetch', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, { prefetch: 10 });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      expect(connection.channel.prefetch).toHaveBeenCalled();
      expect(connection.channel.prefetch).toHaveBeenCalledWith(10);
    });

    it('should not set channel prefetch', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, { prefetch: undefined });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      expect(connection.channel.prefetch).not.toHaveBeenCalled();
    });
  });

  describe('disconnect', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should stop watcher', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      expect(mockWatcher.stop).not.toHaveBeenCalled();
      await component.disconnect();
      expect(mockWatcher.stop).toHaveBeenCalledOnce();
    });

    it('should close channel', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any

      expect(channel.close).not.toHaveBeenCalled();
      await component.disconnect();
      expect(channel.close).toHaveBeenCalledOnce();
    });

    it('should close connection', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      expect(connection.close).not.toHaveBeenCalled();
      await component.disconnect();
      expect(connection.close).toHaveBeenCalledOnce();
    });
  });

  describe('reconnect', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (amqplib as any).clearMock();
      mockWatcher.mockClear();
    });
    it('should reconnect if initial connection failed', async () => {
      const component = new RabbitmqComponent();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { mock: amqplibMock, mockSettings } = amqplib as any;
      mockSettings.throwOnConnect = 'Mock Error';
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      expect(amqplibMock.connection).toBeNull();
      mockSettings.throwOnConnect = false;
      await mockWatcher.mockRun();
      expect(amqplibMock.connection).not.toBeNull();
    });

    it('should reconnect if connection error', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      expect(amqplib.connect).toHaveBeenCalledOnce();
      expect(connection).toBeDefined();
      connection.emit('error', 'mock-reason');
      await mockWatcher.mockRun();
      expect(amqplib.connect).toHaveBeenCalledTimes(2);
    });

    it('should reconnect if connection closed', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      expect(amqplib.connect).toHaveBeenCalledOnce();
      expect(connection).toBeDefined();
      connection.emit('close', 'mock-reason');
      await mockWatcher.mockRun();
      expect(amqplib.connect).toHaveBeenCalledTimes(2);
    });
  });

  describe('setup', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });
    it('should setup before connected', async () => {
      const component = new RabbitmqComponent();
      await component.setup({ exchange: 'mock-exchange' });
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel).toBeDefined();
      expect(channel.assertExchange).toHaveBeenCalledOnce();
    });

    it('should setup when connected', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel.assertExchange).not.toHaveBeenCalled();
      await component.setup({ exchange: 'mock-exchange' });
      expect(channel).toBeDefined();
      expect(channel.assertExchange).toHaveBeenCalledOnce();
    });

    it('should keep setup options order', async () => {
      const component = new RabbitmqComponent();
      await component.setup({ exchange: 'mock-exchange-1', type: 'direct' });
      await component.setup({ exchange: 'mock-exchange-2', type: 'direct' });
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel).toBeDefined();
      expect(channel.assertExchange).toHaveBeenCalledTimes(2);
      expect(channel.assertExchange).toHaveBeenNthCalledWith(1, 'mock-exchange-1', 'direct');
      expect(channel.assertExchange).toHaveBeenNthCalledWith(2, 'mock-exchange-2', 'direct');
    });

    it('should assert exchange', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      await component.setup({ exchange: 'mock-exchange', type: 'direct' });
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel.assertExchange).toHaveBeenCalledOnce();
      expect(channel.assertExchange).toHaveBeenCalledWith('mock-exchange', 'direct');
    });

    it('should not assert exchange', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      await component.setup({ queue: 'mock-queue', type: 'direct' });
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel.assertExchange).not.toHaveBeenCalledOnce();
    });

    it('should assert queue with defaults', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      await component.setup({ queue: 'mock-queue' });
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel.assertQueue).toHaveBeenCalledOnce();
      expect(channel.assertQueue).toHaveBeenCalledWith('mock-queue', {
        durable: true,
        exclusive: undefined,
      });
    });

    it('should not assert queue', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      await component.setup({ exchange: 'mock-exchange' });
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel.assertQueue).not.toHaveBeenCalled();
    });

    it('should bind queue to exchange', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      await component.setup({
        exchange: 'mock-exchange',
        queue: 'mock-queue',
        routingKey: 'mock-routing-key',
      });
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(channel.bindQueue).toHaveBeenCalledOnce();
      expect(channel.bindQueue).toHaveBeenCalledWith(
        'mock-queue',
        'mock-exchange',
        'mock-routing-key',
      );
    });

    it('should not bind queue to exchange', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      await component.setup({ queue: 'mock-queue', routingKey: 'mock-routing-key' });
      expect(channel.bindQueue).not.toHaveBeenCalled();
      await component.setup({ exchange: 'mock-exchange', routingKey: 'mock-routing-key' });
      expect(channel.bindQueue).not.toHaveBeenCalled();
      await component.setup({ exchange: 'mock-exchange', queue: 'mock-queue' });
      expect(channel.bindQueue).not.toHaveBeenCalled();
    });

    it('should assert fanout exchange', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      await component.setup({ exchange: 'mock-exchange', type: 'fanout' });
      expect(channel.assertExchange).toHaveBeenCalledOnce();
      expect(channel.assertExchange).toHaveBeenCalledWith('mock-exchange', 'fanout');
    });

    it('should assert exclusive queue', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      const {
        connection: { channel },
      } = (amqplib as any).mock; // eslint-disable-line @typescript-eslint/no-explicit-any
      await component.setup({ queue: 'mock-queue', exclusive: true });
      expect(channel.assertQueue).toHaveBeenCalledOnce();
      expect(channel.assertQueue).toHaveBeenCalledWith('mock-queue', {
        durable: true,
        exclusive: true,
      });
    });

    it('should apply setup options after reconnect', async () => {
      expect(true).toBeTruthy();
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      await component.setup({
        exchange: 'mock-exchange',
        type: 'fanout',
        queue: 'mock-queue',
        exclusive: true,
        routingKey: 'mock-routing-key',
      });
      expect(channel.assertExchange).toHaveBeenCalledOnce();
      expect(channel.assertQueue).toHaveBeenCalledOnce();
      expect(channel.bindQueue).toHaveBeenCalledOnce();
      await connection.emit('error', 'mock-reason');
      await mockWatcher.mockRun();
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(channel.assertExchange).toHaveBeenCalledTimes(2);
      expect(channel.assertQueue).toHaveBeenCalledTimes(2);
      expect(channel.bindQueue).toHaveBeenCalledTimes(2);
    });
  });

  describe('consume', () => {
    it('should consume before connected', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn();
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      expect(channel.consume).toHaveBeenCalledOnce();
      expect(channel.consume).toHaveBeenCalledWith('mock-queue', expect.any(Function), {
        consumerTag: 'mock-tag',
      });
    });

    it('should consume after connected', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const handler = jest.fn();
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      expect(channel.consume).toHaveBeenCalledOnce();
      expect(channel.consume).toHaveBeenCalledWith('mock-queue', expect.any(Function), {
        consumerTag: 'mock-tag',
      });
    });

    it('should call handler and parse content from buffer', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn();
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const data = { mock: true };
      await channel.receive('mock-queue', { content: Buffer.from(JSON.stringify(data)) });
      expect(handler).toHaveBeenCalledOnce();
      expect(handler.mock.calls[0][0]).toMatchObject({ payload: { mock: true } });
    });

    it('should pass message fields', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn();
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const content = Buffer.from(JSON.stringify({ mock: true }));
      await channel.receive('mock-queue', {
        content,
        fields: { exchange: 'mock-exchange', routingKey: 'mock-key', other: 'other' },
      });
      expect(handler).toHaveBeenCalledOnce();
      const message = handler.mock.calls[0][0];
      expect(message).toHaveProperty('exchange', 'mock-exchange');
      expect(message).toHaveProperty('routingKey', 'mock-key');
      expect(message).not.toHaveProperty('other');
    });

    it('should pass message properties', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn();
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const content = Buffer.from(JSON.stringify({ mock: true }));
      await channel.receive('mock-queue', {
        content,
        properties: { replyTo: 'mock-queue', correlationId: 'mock-id', other: 'other' },
      });
      expect(handler).toHaveBeenCalledOnce();
      const message = handler.mock.calls[0][0];
      expect(message).toHaveProperty('replyTo', 'mock-queue');
      expect(message).toHaveProperty('correlationId', 'mock-id');
      expect(message).not.toHaveProperty('other');
    });

    it('should acknowledge message if handler returns truth value', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn(() => Promise.resolve(true));
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const content = Buffer.from(JSON.stringify({ mock: true }));
      await channel.receive('mock-queue', { id: 1, content });
      expect(channel.ack).toHaveBeenCalled();
      expect(channel.ack.mock.calls[0][0]).toHaveProperty('id', 1);
      expect(channel.nack).not.toHaveBeenCalled();
    });

    it('should acknowledge message if handler returns undefined', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn(() => Promise.resolve(undefined));
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const content = Buffer.from(JSON.stringify({ mock: true }));
      await channel.receive('mock-queue', { id: 1, content });
      expect(channel.ack).toHaveBeenCalled();
      expect(channel.ack.mock.calls[0][0]).toHaveProperty('id', 1);
      expect(channel.nack).not.toHaveBeenCalled();
    });

    it('should acknowledge message if handler returns null', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn(() => Promise.resolve(null));
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const content = Buffer.from(JSON.stringify({ mock: true }));
      await channel.receive('mock-queue', { id: 1, content });
      expect(channel.ack).toHaveBeenCalled();
      expect(channel.nack).not.toHaveBeenCalled();
      expect(channel.ack.mock.calls[0][0]).toHaveProperty('id', 1);
    });

    it('should not acknowledge message if handler returns other falsy value', async () => {
      const component = new RabbitmqComponent();
      const handler = jest.fn(() => Promise.resolve(false));
      await component.consume({ queue: 'mock-queue', consumerTag: 'mock-tag' }, handler);
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      const content = Buffer.from(JSON.stringify({ mock: true }));
      await channel.receive('mock-queue', { id: 1, content });
      expect(channel.ack).not.toHaveBeenCalled();
      expect(channel.nack).toHaveBeenCalled();
      expect(channel.nack.mock.calls[0][0]).toHaveProperty('id', 1);
    });
  });

  describe('publish', () => {
    it('should publish message', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      await component.publish('mock-exchange', 'mock-queue', { mock: true });
      expect(channel.publish).toHaveBeenCalledOnce();
      const [exchange, queue, buffer] = channel.publish.mock.calls[0];
      expect(exchange).toEqual('mock-exchange');
      expect(queue).toEqual('mock-queue');
      const content = JSON.parse(buffer.toString('utf-8'));
      expect(content).toMatchObject({ mock: true });
    });

    it('should use message id', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      await component.publish('mock-exchange', 'mock-queue', { id: '123' });
      expect(channel.publish).toHaveBeenCalledOnce();
      const [, , buffer] = channel.publish.mock.calls[0];
      const content = JSON.parse(buffer.toString('utf-8'));
      expect(content).toMatchObject({ id: '123' });
    });

    it('should generate message id (uuid-v4)', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      await component.publish('mock-exchange', 'mock-queue', { mock: true });
      expect(channel.publish).toHaveBeenCalledOnce();
      const [, , buffer] = channel.publish.mock.calls[0];
      const content = JSON.parse(buffer.toString('utf-8'));
      expect(content).toMatchObject({ id: 'uuid-v4' });
    });

    it('should use publish options', async () => {
      const component = new RabbitmqComponent();
      await component.connect(rmqConnectionOptions, rmqChannelOptions);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { connection } = (amqplib as any).mock;
      const { channel } = connection;
      await component.publish(
        'mock-exchange',
        'mock-queue',
        { mock: true },
        { replyTo: 'mock-reply-to', correlationId: 'mock-id' },
      );
      expect(channel.publish).toHaveBeenCalledOnce();
      const [, , , options] = channel.publish.mock.calls[0];
      expect(options).toMatchObject({ replyTo: 'mock-reply-to', correlationId: 'mock-id' });
    });
  });
});
