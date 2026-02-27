import { Logger } from '@bsgg/lib/logger';
import Redis, { RedisOptions } from 'ioredis';

import { RedisComponentInterface } from './redis.component.interface';

export class RedisComponent implements RedisComponentInterface {
  private readonly logger: Logger;
  private redisClient: Redis;

  constructor(redisOptions: RedisOptions) {
    this.logger = new Logger('Redis');
    this.redisClient = new Redis(redisOptions);
    this.redisClient.on('connect', () => {
      this.logger.info('Redis connected!');
    });
    this.redisClient.on('close', () => {
      this.logger.info('Redis disconnected!');
    });
  }

  async connect(): Promise<void> {
    await this.redisClient.connect();
  }

  async disconnect(): Promise<void> {
    await this.redisClient.disconnect();
  }

  async get(id: string): Promise<any> {
    const data = await this.redisClient.get(id);
    return JSON.parse(data as string);
  }

  async set(key: string, data: unknown, expirable = false, expireInSeconds = 60): Promise<boolean> {
    await this.redisClient.set(key, JSON.stringify(data));
    if (expirable) {
      await this.redisClient.expire(key, expireInSeconds);
    }

    return true;
  }

  async delete(id: string): Promise<boolean> {
    await this.redisClient.del(id);
    return true;
  }

  async deleteAll(): Promise<string> {
    return await this.redisClient.flushall();
  }

  public get client() {
    return this.redisClient;
  }
}
