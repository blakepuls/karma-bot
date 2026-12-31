import { CacheValue } from '@lib/cache';
import { CacheTypes } from '@lib/cache/types';

/**
 * @typedef {Object} UseState
 * @template T
 * @property {T} data - The data property
 * @member {number} 100
 * @property {function(data: T): Promise<void>} set - The set method
 * @member {number} 200
 * @property {function(): Promise<void>} del - The del method
 * @member {number} 300
 */
export type UseState<T> = T & {
  /**
   * Set the state in cache.
   */
  set(data: Partial<T>): void | Promise<void>;
  /**
   * Delete the state from cache.
   */
  end(): void | Promise<void>;
  /**
   * Get the expiration time of the state in cache.
   * @returns {number} The expiration time in milliseconds.
   */
  getExpires(): number | Promise<number>;
};

export type StateData<C extends keyof CacheTypes> = CacheValue<C>['data'] & {
  id: string;
};

export type StateOptions<C extends keyof CacheTypes, Data = CacheValue<C>['data']> = {
  /**
   * The name of the cache schema. This defines the structure and type of the cached data.
   */
  schema: C;

  /**
   * Optional. Determines whether the time-to-live (TTL) of the cache is extended with every get/set operation.
   * If true, it keeps the state active as long as it's being used.
   */
  persist?: boolean;

  /**
   * The duration in seconds before the state expires and is considered invalid or stale.
   */
  expires: number;

  /**
   * Defines the scope of the state, determining what it's attached to.
   */
  scope: 'global' | 'guild' | 'user';
  onExpire?: (state: StateData<C>) => void | Promise<void>;
  get?: (state: StateData<C>) => Data | Promise<Data>;
  set?: (state: Data) => CacheValue<C>['data'] | Promise<CacheValue<C>['data']>;
};

export type State<C extends keyof CacheTypes, Data = CacheValue<C>['data']> = StateOptions<C, Data>;

export function createState<C extends keyof CacheTypes, D = CacheValue<C>['data']>(
  options: StateOptions<C, D>,
): State<C, D> {
  return {
    ...options,
  };
}
