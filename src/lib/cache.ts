import { Cluster, Redis } from 'ioredis';
import NodeCache from 'node-cache';

export interface CacheOptions {
  ttl?: number;
  checkperiod?: number;
  forceNodeCache?: boolean;
}

export enum CacheType {
  NODE_CACHE,
  REDIS,
}

type RedisClient = Redis | Cluster;

export default class Cache {
  private cacheType: CacheType;
  private nodeCache?: NodeCache;
  private redisClient?: RedisClient;
  private readonly defaultTTL: number = 60;
  private readonly CACHE_KEY_PREFIX: string = `cache_instance_`;

  constructor(redisClient?: RedisClient, options?: CacheOptions) {
    this.defaultTTL = options?.ttl || this.defaultTTL;
    this.initializeCache(redisClient, options);
  }

  private initializeCache(redisClient?: RedisClient, options?: CacheOptions) {
    if (options?.forceNodeCache || !redisClient) {
      this.setupNodeCache(options);
    } else {
      this.setupRedisCache(redisClient);
    }
  }

  private setupNodeCache(options?: CacheOptions) {
    this.cacheType = CacheType.NODE_CACHE;
    this.nodeCache = new NodeCache({
      stdTTL: this.defaultTTL,
      checkperiod: options?.checkperiod || 120,
    });
  }

  private setupRedisCache(redisClient: RedisClient) {
    this.cacheType = CacheType.REDIS;
    this.redisClient = redisClient;
  }

  private getNodeCacheInstance(): NodeCache {
    if (!this.nodeCache) {
      throw new Error('NodeCache not initialized.');
    }
    return this.nodeCache;
  }

  private getRedisClientInstance(): RedisClient {
    if (!this.redisClient) {
      throw new Error('Redis client not initialized.');
    }
    return this.redisClient;
  }

  private prefixedKey(key: string): string {
    return `${this.CACHE_KEY_PREFIX}${key}`;
  }

  set(key: string, value: unknown, ttl: number = this.defaultTTL): boolean | Promise<boolean> {
    const prefixed = this.prefixedKey(key);
    if (this.cacheType === CacheType.NODE_CACHE) {
      return this.getNodeCacheInstance().set(prefixed, value, ttl);
    } else {
      return this.getRedisClientInstance()
        .set(prefixed, JSON.stringify(value), 'EX', ttl)
        .then(() => true);
    }
  }

  get<T>(key: string): T | null | Promise<T | null> {
    const prefixed = this.prefixedKey(key);
    if (this.cacheType === CacheType.NODE_CACHE) {
      return this.getNodeCacheInstance().get<T>(prefixed) ?? null;
    }
    return this.getRedisClientInstance()
      .get(prefixed)
      .then((data) => (data ? (JSON.parse(data) as T) : null));
  }

  del(key: string): number | Promise<number> {
    const prefixed = this.prefixedKey(key);
    if (this.cacheType === CacheType.NODE_CACHE) {
      return this.getNodeCacheInstance().del(prefixed);
    } else {
      return this.getRedisClientInstance().del(prefixed);
    }
  }

  flush(): void | Promise<number | void | undefined> {
    if (this.cacheType === CacheType.NODE_CACHE) {
      const keysToDelete = this.getNodeCacheInstance().keys();
      keysToDelete.forEach((key) => this.getNodeCacheInstance().del(key));
    } else {
      return this.getRedisClientInstance()
        .keys(`${this.CACHE_KEY_PREFIX}*`)
        .then((keys) => {
          if (keys.length) {
            return this.getRedisClientInstance().del(...keys);
          }
        });
    }
  }

  keys(): string[] | Promise<string[]> {
    if (this.cacheType === CacheType.NODE_CACHE) {
      return this.getNodeCacheInstance().keys();
    } else {
      return this.getRedisClientInstance().keys(`${this.CACHE_KEY_PREFIX}*`);
    }
  }
}
