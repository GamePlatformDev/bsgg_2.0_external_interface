import { DeferredOptions } from './deferred.types';

export class Deferred {
  private readonly _promise: Promise<unknown>;
  private resolver: (value: unknown) => void;
  private rejector: (reason?: unknown) => void;
  private readonly signal: AbortSignal | null = null;

  constructor(options?: DeferredOptions) {
    const handleTimeout = () => {
      this.reject(new Error('ETIMEOUT'));
    };
    if (options?.timeout) {
      if (options?.timeout <= 0) {
        throw new Error('Invalid Timeout Value');
      }
      this.signal = AbortSignal.timeout(options.timeout);
      this.signal.addEventListener('abort', handleTimeout);
    }
    this._promise = new Promise((resolve, reject) => {
      this.resolver = resolve;
      this.rejector = reject;
    })
      .catch()
      .finally(() => {
        this.signal?.removeEventListener('abort', handleTimeout);
      });
  }

  get promise() {
    return this._promise;
  }

  resolve(data: unknown) {
    this.resolver(data);
  }

  reject(reason?: unknown) {
    this.rejector(reason);
  }
}
