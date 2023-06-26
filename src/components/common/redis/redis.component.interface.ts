export interface RedisComponentInterface {
  connect(): Promise<void>;

  disconnect(): Promise<void>;

  get(id: string): Promise<any>;

  set(key: string, data: unknown, expirable: boolean, expireInSeconds: number): Promise<boolean>;

  delete(id: string): Promise<boolean>;

  deleteAll(): Promise<string>;
}
