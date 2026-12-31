---
title: Cache
sidebar:
  order: 4
---

Cache systems are a crucial component for efficient data storage and retrieval. In this project, cache configuration is handled in the `config.ts` and `schema.ts` file, learn more about [Configuration](/docs/schema) here. You can choose between two types of cache: LRU and Redis.

### LRU vs Redis Cache

- **LRU (Least Recently Used)**: This is an in-memory cache. It stores a limited amount of data, discarding the least recently used items first when the cache limit is reached. This is suitable for applications with limited cache size requirements and where data can be stored in memory.

- **Redis**: Redis is an advanced key-value store. It is often used as a cache and message broker. Redis supports different data structures such as strings, hashes, lists, sets, and more. It's suitable for distributed systems where cache needs to be shared across multiple processes or servers.

### Schema Definition in `schema.ts`

The cache system is strongly tied to schemas defined in `packages/lib/cache/schema.ts`. A schema in this context is a blueprint that describes the structure and type of data that the cache will handle.

#### Example: Defining a Schema

Here's an example of how to define a schema:

```ts
export const countStateSchema = new Schema({
  dataType: "json",
  ttl: 1000,
  data: {
    lastUserId: "string",
    count: {
      type: "number",
      default: 0,
    },
  },
});
```

:::note
**Important**: After updating the schema, you must run `yarn cache:generate` to generate type interfaces for the new schema.
:::
