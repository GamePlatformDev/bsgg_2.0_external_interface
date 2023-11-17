import { ConsumeOptions, MockConsumeHandler } from './rabbitmq.types';

export class MockRabbitMQComponent {
  private consumers: {
    [queue: string]: MockConsumeHandler;
  } = {};

  private rpcCalls = 0;
  rpcResponses: unknown[] = [];

  mockClear() {
    this.consumers = {};
    this.rpcCalls = 0;
    this.rpcResponses = [];
  }

  async mockReceive(queue: string, payload: unknown, replyTo?: string | null) {
    const consumer = this.consumers[queue];
    if (consumer) return consumer({ payload, replyTo });
  }

  connect = jest.fn();
  setup = jest.fn();
  consume = jest.fn().mockImplementation((options: ConsumeOptions, handler: MockConsumeHandler) => {
    if (!options.queue) return;
    this.consumers[options.queue] = handler;
  });
  publish = jest.fn();

  rpc = jest.fn().mockImplementation(() => {
    const response = this.rpcResponses[this.rpcCalls++];
    if (response instanceof Error) throw response;
    return Promise.resolve(response);
  });
}
