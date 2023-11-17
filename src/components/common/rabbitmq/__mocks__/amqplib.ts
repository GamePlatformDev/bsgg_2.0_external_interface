const amqplib: any = jest.createMockFromModule('amqplib');

const assertQueue = jest.fn();
const assertExchange = jest.fn();
const bindQueue = jest.fn();

class MockChannel {
  private handlers: { [queue: string]: (message: any) => Promise<void | boolean> } = {};
  prefetch = jest.fn();
  assertExchange = assertExchange;
  assertQueue = assertQueue;
  bindQueue = bindQueue;
  consume = jest.fn((queue: string, handler: (message: any) => Promise<void | boolean>) => {
    this.handlers[queue] = handler;
  });
  publish = jest.fn();
  close = jest.fn();
  ack = jest.fn();
  nack = jest.fn();

  async receive(queue: string, message: any) {
    if (this.handlers[queue]) {
      await this.handlers[queue](message);
    }
  }
}

class MockConnection {
  public channel: MockChannel;
  private handlers: { [event: string]: (reason?: any) => void } = {};

  createChannel = jest.fn(() => {
    this.channel = new MockChannel();
    return Promise.resolve(this.channel);
  });

  close = jest.fn();

  once = jest.fn((event: string, handler: (reason?: any) => void) => {
    this.handlers[event] = handler;
  });

  emit(event: string, reason: string) {
    if (this.handlers[event]) this.handlers[event](reason);
  }
}

const defaultMockSettings = { throwOnConnect: null, assertDelay: 0 };
amqplib.clearMock = () => {
  amqplib.mockSettings = { ...defaultMockSettings };
  amqplib.mock = { connection: null };
};
amqplib.clearMock();

amqplib.connect = jest.fn(() => {
  if (amqplib.mockSettings.throwOnConnect) {
    return Promise.reject(new Error(amqplib.mock.throwOnConnect));
  }
  const connection = new MockConnection();
  amqplib.mock.connection = connection;
  return Promise.resolve(connection);
});

export default amqplib;
