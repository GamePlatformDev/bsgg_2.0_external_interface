export class MockRabbitmqComponent {
  private handler: (data: unknown) => Promise<void>;
  private rpcResponses: unknown[] = [];
  private rpcCalls = 0;

  mockClear() {
    this.handler = () => Promise.resolve();
    this.rpcResponses = [];
    this.rpcCalls = 0;
  }

  async mockReceive(data: unknown) {
    if (this.handler) await this.handler(data);
  }

  connect = jest.fn();

  disconnect = jest.fn();

  setup = jest.fn();

  consume = jest.fn((setup: unknown, handler: (data: unknown) => Promise<void>) => {
    this.handler = handler;
  });

  publish = jest.fn();

  rpc = jest.fn().mockImplementation(() => {
    const response = this.rpcResponses[this.rpcCalls++];
    if (response instanceof Error) throw response;
    return Promise.resolve(response);
  });
}
