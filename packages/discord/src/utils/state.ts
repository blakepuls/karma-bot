import { type State } from '@/types';
import { UseState } from '@/types/State';
import { getClients } from '@lib/utils';
import * as schemas from '@lib/cache/schema';

export type ExtractStateData<T> = T extends State<any, infer D> ? D : unknown;

/**
 * Create an object that can be used to get, set, and delete data from state (cache).
 * **Queries the data on creation.**
 */
export async function createUseState<D, S extends State<any, any>>(
  state: S | undefined,
  id: string | undefined,
): Promise<UseState<ExtractStateData<S>>> {
  if (!id) throw new Error('Cannot query state without an id.');

  if (!state?.schema) return undefined!;

  const { cache } = await getClients();
  if (!cache) throw new Error('Cache client not created');

  var cached = await cache.get(state.schema, id);

  // If it isn't in the cache, we need to apply the default values
  if (!cached) {
    const schemaName = state.schema.replace('Schema', '');
    // @ts-ignore
    const schema = schemas[schemaName] || schemas[`${schemaName}Schema`];

    if (schema) {
      const data = schema.default();
      cached = {
        expires: state.expires,
        data,
      };
    }
  }

  var data = state.get && cached ? await state.get(cached.data) : cached?.data;

  //If the state is still being used and updated, then extend the TTL
  if (cached && state.persist) {
    await cache.set(state.schema, { id, expires: state.expires, data: cached.data });

    if (state.onExpire) {
      cache.addExpirationCallback(`${state.schema}:${id}`, () => {
        state.onExpire?.(state);
      });
    }
  }

  const set = async (value: D) => {
    const processedData = state?.set ? await state.set(data) : value;
    const processedValue = state?.set ? await state.set(value) : value;
    const newData = { ...processedData, ...processedValue };

    // Remove methods from newData (Removes circular error)
    for (const key in newData) {
      if (typeof newData[key] === 'function') {
        delete newData[key];
      }
    }

    await cache.set(state.schema, { id, expires: state.expires, data: newData });
    Object.assign(state, newData);
  };

  if (state.onExpire) {
    cache.addExpirationCallback(`${state.schema}:${id}`, () => {
      state.onExpire?.(state);
    });
  }

  const end = async () => {
    await cache.delete(state.schema, id);
  };

  const getExpires = async () => {
    const cached = await cache.get(state.schema, id);
    return cached?.expires || null;
  };

  const useState = { ...data, id, set, end, getExpires };

  return useState;
}
