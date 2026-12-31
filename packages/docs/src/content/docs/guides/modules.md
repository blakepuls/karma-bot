---
title: Modules
sidebar:
  order: 1
---

## Introduction to Module System

The module system is an integral part of this projects architecture, designed to enhance functionality and maintainability of your application. It allows developers to encapsulate specific functionalities into distinct units, facilitating abstractions like **cached states**, **cooldowns**, and **slash command deployment**.

### Creating Module Files

To create a module, a `.module.ts` file should be placed inside the `/modules` directory. Modules can be organized effectively by nesting them within subdirectories under `/modules`. It's possible to export multiple modules from a single file, promoting organized and efficient module management.

Modules in this system are categorized into four types: `command`, `button`, `select`, and `event`. Each module type serves a specific purpose, allowing for diverse interactions and responses within the application. To create a module of any type, you should export one of these factory functions:

- `createEventModule(options)`
- `createCommandModule(options)`
- `createButtonModule(options)`
- `createSelectModule(options)`

### Module Options and Structure

Each module function requires an options object, where the properties depend on the module type. These options are essential in defining the behavior and capabilities of the module. Common base options include:

```ts
name?: string;
event?: Event;
state?: State<any>;
enabled?: boolean;
cooldown?: Cooldown;
execute: async () => {};
```

### Examples

Here's an example demonstrating the creation of a `messageCreate` event module:

```ts
export const onMessage = createEventModule({
  event: "messageCreate",
  enabled: true,
  execute: async ({ client }, message) => {
    message.reply("Hello, World!");
  },
});
```

In this example we create a `slash command` module.

```ts
const exampleCommand = new SlashCommandBuilder()
  .setName("example")
  .setDescription("Example of how slash commands work");

export const example = createCommandModule({
  command: exampleCommand,
  execute: async ({ client }, interaction) => {
    await interaction.reply({
      content: "Hello, World!",
    });
  },
});
```
