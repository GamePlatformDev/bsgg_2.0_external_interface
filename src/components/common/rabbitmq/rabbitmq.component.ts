import { Logger } from '@bsgg/lib/logger';
import { Watcher } from '@bsgg/lib/watcher';
import amqplib, { Channel, Connection, Options } from 'amqplib';
import { mapSeries } from 'async';
import { isMatch, isNil } from 'lodash';
import { v4 as uuid } from 'uuid';

import { RabbitmqComponentInterface } from './rabbitmq.component.interface';
import {
  ChannelOptions,
  ConsumeHandler,
  ConsumeOptions,
  ExpectItem,
  ExpectOptions,
  MessagePayload,
  OutcomingMessage,
  RpcError,
  RpcMessagePayload,
  SetupOptions,
} from './rabbitmq.types';

export class RabbitmqComponent implements RabbitmqComponentInterface {
  private connection: Connection | null;
  private channel: Channel | null;
  private readonly watcher: Watcher;
  private connected = false;
  private readonly logger: Logger;

  private consumers: Array<[ConsumeOptions, ConsumeHandler]> = [];
  private setupEntries: SetupOptions[] = [];

  private expected: ExpectItem[] = [];

  constructor() {
    this.watcher = new Watcher(5000);
    this.logger = new Logger('RabbitMQ');
  }

  /**
   * "Creates stable connection which supports reconnection
   * @param options - Options.Connect
   * @param {ChannelOptions} channelOptions - ChannelOptions
   */
  async connect(options: Options.Connect, channelOptions: ChannelOptions) {
    this.watcher.start(async () => {
      if (this.connected) return;
      this.logger.info('Reconnecting...');
      await this.createConnection(options, channelOptions);
    });

    if (this.connection) {
      throw new Error('Connection already created');
    }

    await this.createConnection(options, channelOptions);
  }

  async disconnect() {
    this.watcher.stop();
    this.channel?.close();
    this.connection?.close();
    this.channel = null;
    this.connection = null;
    this.connected = false;
    this.logger.info('Disconnected');
  }

  /**
   * It creates a connection to RabbitMQ, sets up the channel, and then applies the setup and consumer
   * options
   * @param options - Options.Connect - This is the connection options that you pass to the connect
   * method.
   * @param {ChannelOptions} channelOptions - ChannelOptions = {}
   * @returns The connection object
   */
  private async createConnection(options: Options.Connect, channelOptions: ChannelOptions = {}) {
    this.connection = await amqplib.connect(options).catch((err) => {
      this.logger.error(`Connection failed: ${err.message}`);
      return null;
    });

    this.connected = !!this.connection;
    if (!this.connection) {
      return;
    }
    this.logger.info('Connected to broker');

    this.connection.once('error', (err) => {
      this.logger.error(`Connection error ${err.message}`);
      this.connection = null;
      this.channel = null;
      this.connected = false;
    });

    this.connection.once('close', (reason) => {
      this.logger.warn(`Connection closed ${reason}`);
      this.connected = false;
      this.connection = null;
      this.channel = null;
    });

    this.channel = await this.connection.createChannel();
    if (channelOptions.prefetch) await this.channel.prefetch(channelOptions.prefetch);

    await mapSeries(this.setupEntries, async (setupEntry: SetupOptions) =>
      this.applySetup(setupEntry),
    );
    await mapSeries(this.consumers, async ([options, handler]: [ConsumeOptions, ConsumeHandler]) =>
      this.applyConsumer(options, handler),
    );
  }

  /**
   * It asserts an exchange, a queue, and binds the queue to the exchange
   * @param {SetupOptions} options - SetupOptions
   * @returns A promise that resolves when the exchange, queue, and binding have been created.
   */
  private async applySetup(options: SetupOptions) {
    if (!this.channel) return;
    const { exchange, queue, routingKey, type, exclusive } = options;
    if (exchange) {
      await this.channel.assertExchange(exchange, type ?? 'direct');
      this.logger.info(`Exchange ${exchange} asserted`);
    }
    if (queue) {
      await this.channel.assertQueue(queue, { exclusive, durable: true });
      this.logger.info(`Queue ${queue} asserted`);
    }
    if (exchange && queue && routingKey) {
      await this.channel.bindQueue(queue, exchange, routingKey);
      this.logger.info(`Queue ${queue} bound to exchange ${exchange}`);
    }
  }

  /**
   * It consumes messages from a queue and passes them to a handler function
   * @param {ConsumeOptions} options - ConsumeOptions
   * @param {ConsumeHandler} handler - ConsumeHandler
   * @returns a promise that resolves to the consumerTag.
   */
  private async applyConsumer(options: ConsumeOptions, handler: ConsumeHandler) {
    if (!this.channel) return;
    const { queue, consumerTag } = options;
    await this.channel.consume(
      queue,
      async (msg) => {
        if (!msg) return;
        const { exchange, routingKey } = msg.fields ?? {};
        const { replyTo, correlationId } = msg.properties ?? {};
        let payload: MessagePayload;
        try {
          payload = JSON.parse(msg.content.toString('utf-8'));
        } catch (err) {
          this.channel?.nack(msg);
          return;
        }

        // Handle message and ack/nack
        const handled = await handler({ exchange, routingKey, payload, replyTo, correlationId });
        if (handled || isNil(handled)) {
          await this.channel?.ack(msg);
        } else {
          await this.channel?.nack(msg);
        }

        // Handle Expected messages
        const expected = this.expected.filter((item) => isMatch(payload, item.query));
        expected.forEach(({ resolver }) => resolver(payload));
      },
      { consumerTag },
    );
  }

  /**
   * It adds the setup options to the list of setup options, and if the channel is already open, it
   * applies the setup options to the channel
   * @param {SetupOptions} options - SetupOptions
   */
  async setup(options: SetupOptions) {
    this.setupEntries = this.setupEntries.concat(options);
    if (this.channel) await this.applySetup(options);
  }

  /**
   * It adds a new consumer to the list of consumers, and if the channel is already open, it applies
   * the consumer to the channel
   * @param {ConsumeOptions} options - ConsumeOptions
   * @param {ConsumeHandler} handler - ConsumeHandler
   */
  async consume(options: ConsumeOptions, handler: ConsumeHandler) {
    this.consumers = this.consumers.concat([[options, handler]]);
    if (this.channel) await this.applyConsumer(options, handler);
  }

  /**
   * Publishes message to exchange/routingKey(queue)
   * @param exchange {string} Exchange name
   * @param routingKey {string} Routing Key
   * @param message {OutcomingMessage} Message content
   * @param options {Options.Publish} publish options
   */
  async publish(
    exchange = '',
    routingKey = '',
    message: OutcomingMessage = {},
    options?: Options.Publish | undefined,
  ): Promise<string> {
    if (!this.channel) throw new Error("Channel doesn't exist");
    if (!message.id) {
      message.id = uuid();
    }
    const buffer = Buffer.from(JSON.stringify(message));
    this.channel.publish(exchange, routingKey, buffer, options);
    return message.id as string;
  }

  /**
   * Returns promise which is resolved once message matching query is received or rejected by timeout if passed in options
   * @param {object | object[]} queries to wait for
   * @param {options} options
   * @returns Promise<unknown>|Promise<unknown>[]
   */
  private expect(
    queries: object[] | object = [],
    options: ExpectOptions = {},
  ): Promise<unknown> | Promise<unknown>[] {
    const queriesArr = Array.isArray(queries) ? queries : [queries];
    const expects = queriesArr.map((query) => {
      let resolver: (value: unknown) => void = () => null;
      let rejector: (value: unknown) => void = () => null;
      const promise = new Promise((resolve, reject) => {
        resolver = resolve;
        rejector = reject;
      }).finally(() => {
        // once promise fulfilled - remove it from expectations
        this.expected = this.expected.filter((item) => !isMatch(item.query, query));
      });

      return { query, promise, resolver, rejector };
    });
    // Handle timeout
    if (options.timeout) {
      const timeout = AbortSignal.timeout(options.timeout);
      timeout.addEventListener('abort', () => {
        expects.forEach(({ rejector }) => rejector(new Error('ETIMEOUT')));
      });
    }
    this.expected = this.expected.concat(expects);
    const promises = expects.map((item) => item.promise);
    return Array.isArray(queries) ? promises : promises[0];
  }

  async rpc(setup: SetupOptions, payload: OutcomingMessage, replyTo: string): Promise<unknown> {
    const id = await this.publish(setup.exchange ?? '', setup.routingKey ?? '', payload, {
      replyTo,
    });
    const result = await this.expect({ id });
    const { data } = result as RpcMessagePayload;
    // this is optional and can be removed
    if (data.error) {
      throw new RpcError(`Rpc Error ${payload.cmd}: ${data.error}`, data.details);
    }
    return result;
  }
}
