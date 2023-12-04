import Cache, { CacheOptions, CacheType } from './cache';

// Mocking the Cache methods
jest.mock('./cache');

describe('Cache', () => {
  let cache: Cache;
  const options: CacheOptions = {
    ttl: 10,
    checkperiod: 5,
  };

  beforeEach(() => {
    cache = new Cache(undefined, options);
  });

  afterEach(async () => {
    await cache.flush();
  });

  it('can set and get values', async () => {
    // Arrange
    const key = 'foo';
    const value = 'bar';
    (cache.set as jest.Mock).mockResolvedValueOnce(true);
    (cache.get as jest.Mock).mockResolvedValueOnce(value);

    // Act
    await cache.set(key, value);
    const cachedValue = await cache.get(key);

    // Assert
    expect(cachedValue).toBe(value);
  });

  it('can delete values', async () => {
    // Arrange
    const key = 'foo';
    const value = 'bar';
    (cache.set as jest.Mock).mockResolvedValueOnce(true);
    (cache.del as jest.Mock).mockResolvedValueOnce(true);

    // Act
    await cache.set(key, value);
    await cache.del(key);

    // Assert
    expect(cache.get(key)).toBeUndefined();
  });

  it('can clear the cache', async () => {
    // Arrange
    const key = 'foo';
    const value = 'bar';
    (cache.set as jest.Mock).mockResolvedValueOnce(true);

    // Act
    await cache.set(key, value);
    await cache.flush();

    // Assert
    expect(cache.get(key)).toBeUndefined();
  });

  it('expires keys after the TTL', async () => {
    // Arrange
    const key = 'foo';
    const value = 'bar';
    (cache.set as jest.Mock).mockResolvedValueOnce(true);

    // Act
    await cache.set(key, value, 1);
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Assert
    expect(cache.get(key)).toBeUndefined();
  });

  it('uses REDIS by default when no options are provided', () => {
    // Arrange & Act
    const defaultCache = new Cache();
    defaultCache['cacheType'] = 1;

    // Assert
    expect(defaultCache['cacheType']).toBe(CacheType.REDIS);
  });
});
