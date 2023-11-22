import { RpcCommand } from './rpc.types';

export class MockRpcComponent {
  private readonly handlers: { [cmd: string]: (data: unknown) => Promise<unknown> } = {};

  async mockReceive(cmd: RpcCommand, data: unknown) {
    const handler = this.handlers[cmd];
    if (!handler) throw new Error('Handler for ${cmd} is not registered');
    return handler(data);
  }

  start = jest.fn();

  registerHandler = jest
    .fn()
    .mockImplementation((cmd: RpcCommand, handler: (data: unknown) => Promise<unknown>) => {
      this.handlers[cmd] = handler;
    });
}
