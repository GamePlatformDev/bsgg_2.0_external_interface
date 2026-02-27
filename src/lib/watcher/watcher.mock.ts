export class MockWatcher {
  private watchFn: () => void | Promise<void>;

  async mockRun() {
    await this.watchFn();
  }

  mockClear() {
    this.watchFn = () => undefined;
  }

  start = jest.fn((watchFn: () => void | Promise<void>) => {
    this.watchFn = watchFn;
  });

  stop = jest.fn();
}
