import { RpcCommand } from './rpc.types';

export interface RpcComponentInterface {
  init(): Promise<void>;

  registerHandler(cmd: RpcCommand, handler: (data: unknown) => Promise<unknown>): void;
}
