import { Redis } from 'ioredis';
import LRU, { LRUCache } from 'lru-cache';
import { CacheDataTypes, CacheTypes } from './types';
import chalk from 'chalk';
import config from '@config';
import { log } from '../utils';

const lightGray = chalk.rgb(175, 175, 175);

const getTime = () => {
  const date = new Date();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  const milliseconds = date.getMilliseconds();
  return `${hours}:${minutes}:${seconds}.${milliseconds}`;
};

function getByteSize(obj: any) {
  // Get the accurate byte size of the cached data
  return Buffer.byteLength(JSON.stringify(obj), 'utf-8');
}

interface ICache {
  get<T extends keyof CacheTypes>(
    type: T,
    key: string,
  ): Promise<CacheValue<T> | null>;
  set<T extends keyof CacheTypes>(
    type: T,
    options: {
      id: string;
      expires: number | 100;
      data: CacheTypes[T];
    },
  ): Promise<void>;
  delete<T extends keyof CacheTypes>(type: T, key: string): Promise<void>;
  clear(): Promise<void>;
}

export type CacheValue<T extends keyof CacheTypes> = {
  expires: number;
  data: CacheTypes[T];
};

// RedisCache
class RedisClient implements ICache {
  private client: Redis;
  expirationCallbacks: Map<string, () => void>;

  private connectionParams() {
    if (process.env.REDIS_URL) {
      return process.env.REDIS_URL;
    }

    if (
      !process.env.REDIS_PASSWORD ||
      !process.env.REDIS_HOST ||
      !process.env.REDIS_PORT
    ) {
      throw new Error('Redis connection parameters are missing');
    }

    return {
      password: process.env.REDIS_PASSWORD,
      host: process.env.REDIS_HOST,
      port: Number(process.env.REDIS_PORT),
    };
  }

  constructor(options: { dispose: (key: string) => void }) {
    // @ts-ignore
    this.client = new Redis(this.connectionParams());
    this.expirationCallbacks = new Map();
    this.setupExpirationListener(options.dispose);
  }

  async get<T extends keyof CacheTypes>(
    type: T,
    id: string,
  ): Promise<CacheValue<T> | null> {
    try {
      const key = `${type}:${id}`;
      const dataType = CacheDataTypes[type];

      if (dataType.toLowerCase() === 'json') {
        const data = (await this.client.call('JSON.GET', key)) as string;
        if (!data) return null;

        return {
          expires: await this.client.ttl(key),
          data: JSON.parse(data),
        };
      }

      const data = (await this.client.get(key)) as any;

      return {
        expires: await this.client.ttl(key),
        data: data,
      };
    } catch (err) {
      console.error(err);
      return null;
    }
  }

  async set<T extends keyof CacheTypes>(
    type: T,
    options: { id: string; expires: number; data: CacheTypes[T] },
  ): Promise<void> {
    try {
      const key = `${type}:${options.id}`;
      const dataType = CacheDataTypes[type];

      if (dataType.toLowerCase() === 'json') {
        await this.client.call(
          'JSON.SET',
          key,
          '.',
          JSON.stringify(options.data),
        );
      } else {
        await this.client.set(key, options.data as any);
      }

      if (options.expires) {
        await this.client.expire(key, options.expires);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async delete<T extends keyof CacheTypes>(type: T, id: string): Promise<void> {
    try {
      const key = `${type}:${id}`;
      await this.client.del(key);
    } catch (err) {
      console.error(err);
    }
  }

  async clear(): Promise<void> {
    await this.client.flushall();
  }

  setupExpirationListener(dispose: (key: string) => void): void {
    const eventChannel = `__keyevent@0__:expired`;
    // @ts-ignore
    const expirationSubscriber = new Redis(this.connectionParams());

    // Configure the subscriber to receive expiration events
    expirationSubscriber.config('SET', 'notify-keyspace-events', 'Ex');

    // Subscribe to the expiration event channel
    expirationSubscriber.subscribe(eventChannel);

    // Set up the event handler for received messages on the eventChannel
    expirationSubscriber.on('message', async (channel, message) => {
      dispose(message);
    });
  }

  addExpirationCallback(
    key: string,
    onExpiration: () => void | Promise<void>,
  ): void {
    this.expirationCallbacks.set(key, onExpiration);
  }

  removeExpirationCallback(key: string): void {
    this.expirationCallbacks.delete(key);
  }

  async connect(): Promise<void> {
    if (this.client.status === 'ready') return;
    if (this.client.status === 'connecting')
      return new Promise((resolve) => this.client.once('connect', resolve));

    // Connect to the redis server, and return true if it was successful
    await new Promise(async (resolve) => {
      await this.client.connect();

      this.client.on('connect', () => {
        log.debug('Connected to redis server');
        resolve(true);
      });
    });
  }
}

// LRUCache
class LRUClient implements ICache {
  private cache: LRUCache<string, any>;

  constructor(options?: LRUCache.Options<string, any, unknown>) {
    this.cache = new LRUCache({
      max: 500,
      maxSize: 5000,
      allowStale: false,
      updateAgeOnGet: false,
      updateAgeOnHas: false,
      ...options,
    });
  }

  async get<T extends keyof CacheTypes>(
    type: T,
    key: string,
  ): Promise<CacheValue<T> | null> {
    const data = this.cache.get(`${type}:${key}`);

    if (!data) return null;

    return {
      expires: this.cache.getRemainingTTL(`${type}:${key}`) / 1000,
      data: data,
    };
  }

  async set<T extends keyof CacheTypes>(
    type: T,
    options: { id: string; expires: number; data: CacheTypes[T] },
  ): Promise<void> {
    this.cache.set(`${type}:${options.id}`, options.data, {
      ttl: options.expires * 1000,
    });
  }

  async delete<T extends keyof CacheTypes>(
    type: T,
    key: string,
  ): Promise<void> {
    this.cache.delete(`${type}:${key}`);
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }
}

export default class CacheClient {
  private cache: ICache;
  expirationCallbacks: Map<string, () => void>;

  constructor(cacheType: 'redis' | 'lru') {
    this.expirationCallbacks = new Map();

    if (cacheType === 'redis') {
      this.cache = new RedisClient({
        dispose: (key) => {
          this.onExpiration(key);
        },
      });
    } else {
      this.cache = new LRUClient({
        max: 500,
        maxSize: 5000,
        sizeCalculation: (value, key) => {
          return 1;
        },
        allowStale: false,
        updateAgeOnGet: false,
        updateAgeOnHas: false,
        dispose: (key, value) => {
          this.onExpiration(key);
        },
      });
    }
  }

  async get<T extends keyof CacheTypes>(
    type: T,
    id: string,
  ): Promise<CacheValue<T> | null> {
    const cached = await this.cache.get(type, id);
    const byteSize = cached?.data ? getByteSize(cached?.data) : 0;
    log.debug(`Cache.get: ${type}:${id} (${byteSize} Bytes)`);
    return cached;
  }

  async set<T extends keyof CacheTypes>(
    type: T,
    options: { id: string; expires: number; data: CacheTypes[T] },
  ): Promise<void> {
    const byteSize = options?.data ? getByteSize(options?.data) : 0;
    log.debug(`Cache.set: ${type}:${options.id} (${byteSize} Bytes)`);
    await this.cache.set(type, options);
  }

  async delete<T extends keyof CacheTypes>(
    type: T,
    key: string,
  ): Promise<void> {
    log.debug(`Cache.delete: ${type}:${key}`);
    await this.cache.delete(type, key);
  }

  async clear(): Promise<void> {
    log.debug(`Cache.clear`);
    await this.cache.clear();
  }

  async update<T extends keyof CacheTypes>(
    type: T,
    id: string,
    data: CacheTypes[T],
    options?: { expires?: number },
  ): Promise<void> {
    const oldData = await this.get(type, id);
    const newData = { ...oldData?.data, ...data };

    await this.cache.set(type, {
      id,
      expires: options?.expires ?? oldData?.expires ?? 0,
      data: newData,
    });

    const byteSize = data ? getByteSize(newData) : 0;
    log.debug(`Cache.update: ${type}:${id} (${byteSize} Bytes)`);
  }

  private onExpiration(key: string): void {
    const callback = this.expirationCallbacks.get(key);
    if (callback) {
      callback();
      this.expirationCallbacks.delete(key);
    }
  }

  async addExpirationCallback(
    key: string,
    onExpiration: () => void | Promise<void>,
  ) {
    this.expirationCallbacks.set(key, onExpiration);
  }

  removeExpirationCallback(key: string): void {
    this.expirationCallbacks.delete(key);
  }

  async connect(): Promise<void> {
    if (this.cache instanceof RedisClient) {
      await this.cache.connect();
    }
  }
}
