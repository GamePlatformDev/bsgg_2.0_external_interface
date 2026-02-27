export class Watcher {
  private readonly timeout: number;
  private interval: NodeJS.Timeout | null;
  private watchFn: () => void | Promise<void>;

  constructor(timeout: number) {
    this.timeout = timeout;
  }

  start(watchFn: () => void | Promise<void>) {
    this.watchFn = watchFn;
    if (this.interval) return;
    this.interval = setInterval(async () => {
      await this.watchFn();
    }, this.timeout);
  }

  stop() {
    if (!this.interval) return;
    clearInterval(this.interval);
  }
}
