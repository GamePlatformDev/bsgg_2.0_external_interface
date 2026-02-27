import config from '@bsgg/config/env';

export const redisConnectionOptions = {
  host: config.get('redis.host'),
  port: config.get('redis.port'),
  password: config.get('redis.password'),
  lazyConnect: config.get('redis.lazy_connect')
};
