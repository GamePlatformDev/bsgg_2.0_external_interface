export class MockDeferred {
  static instances: MockDeferred[] = [];

  static mockClear() {
    MockDeferred.instances = [];
  }

  static mockResolve(i: number, data: unknown) {
    const instance = this.instances[i];
    if (!instance) throw new Error('No instance exists');
    instance.resolve(data);
  }

  static mockReject(i: number, reason: unknown) {
    const instance = this.instances[i];
    if (!instance) throw new Error('No instance exists');
    instance.reject(reason);
  }

  private readonly _promise: Promise<unknown>;
  private resolver: (value: unknown) => void;
  private rejector: (reason?: unknown) => void;

  constructor() {
    this._promise = new Promise((resolve, reject) => {
      this.resolver = resolve;
      this.rejector = reject;
    }).catch();

    MockDeferred.instances.push(this);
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
