import config from './env';

export const rmqConnectionOptions = {
  hostname: config.get('rmq.hostname'),
  username: config.get('rmq.username'),
  password: config.get('rmq.password'),
  port: config.get('rmq.port'),
  automaticRecoveryEnabled: true,
  heartbeat: 580,
  locale: 'en-US',
  networkRecoveryInterval: 1000,
};

export const rmqConfig = {
  clientId: config.get('rmq.clientId'),
  clientSeed: config.get('rmq.clientSeed'),
  instantQueue: config.get('rmq.instantQueue'),
};

export const rmqChannelOptions = {
  prefetch: config.get('rmq.channelPrefetch'),
};
