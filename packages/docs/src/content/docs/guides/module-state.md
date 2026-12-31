---
title: Module State
sidebar:
  order: 2
---

:::note
**Prerequisite**: Before proceeding with this guide, it is recommended to read the [Cache Documentation Page](/docs/schema) to understand the underlying concepts.
:::

States allow for persistent data loosely based on a cache type where the data can be extended or manipulated before going in and out. States are created before the module event is executed.Creation

### Creation

Creating a state can be done by using the `createState()` factory function and providing a `scope`, `schema`, and `expires`. In this example, we're creating a state based on the `countState` cache schema that will persist so long as it's being used, and is attached to each user.

```ts
const countState = createState({
  scope: "user",
  schema: "countState",
  expires: 100,
  persist: true,
});
```

### Usage

When working within a module, you can destructure `state` from the first argument provided by the `execute` method. The state will be fully typed out depending on what is being returned by the state's `get()` method (cache type if `get()` isn't defined)

Here we increment `state.count` by one, and then save it to cache with `state.set(state)`.

```ts
export const countModule = createButtonModule({
  button: countButton,
  state: countState,
  execute: async ({ state }, interaction) => {
    // Update the state
    state.count++;
    await state.set(state);

    interaction.reply({
      content: `Count: ${state.count}`,
      components: [countActionRow()],
    });
  },
});
```

If we were to change the scope from `user` to `guild`, then each user in the server would share the same count.

### Advanced Usage

States come with `get()` and `set()` methods allowing manipulation of data before it's fetched or saved, enhancing data handling and optimization. Consider a scenario where we want to save the `lastUser` who interacted with a module, but only store their ID for efficiency.

Here's an example using `get()` and `set()`:

```ts
const countState = createState({
  scope: "user",
  schema: "countState",
  expires: 100,
  persist: true,
  get: async (cachedState) => {
    const { discord } = getClients();
    const user = await discord?.users.fetch(interaction.user.id);

    return {
      ...cachedState,
      lastUser: user,
    };
  },
  set: (state) => {
    return {
      ...state,
      lastUserId: state.lastUser.id,
    };
  },
});

export const countModule = createButtonModule({
  button: countButton,
  state: countState,
  execute: async ({ state }, interaction) => {
    state.count++;
    state.lastUser = interaction.user;
    await state.set(state);

    interaction.reply({
      content: `Count: ${state.count}, Last User: ${state.lastUser.username}`,
      components: [countActionRow()],
    });
  },
});
```

In this example, `state.lastUser` is dynamically fetched using `state.lastUserId` inside the `get()` method, and only the user's ID is saved using the `set()` method. This approach optimizes cache usage and ensures efficient data handling.
