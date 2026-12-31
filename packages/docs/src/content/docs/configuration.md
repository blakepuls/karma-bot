---
title: Configuration
---

## Environment Variables

The system is designed to load environment variables from two locations: the root-level `/config` directory and the package-level `/config` directories. This setup allows specific packages to override the root environment variables when necessary.

### Valid File Names and Load Order

Environment files should be created in a `/config` directory, and named following these conventions:

1. `.env`: The basic environment file.
2. `.env.{NODE_ENV}`: An environment-specific file, where `{NODE_ENV}` is replaced with your current Node environment (e.g., `development`, `production`).

This order ensures that package-specific configurations can take precedence over the root configurations, allowing for more flexible and targeted environment setups.

### Required Variables

- `DISCORD_CLIENT_ID`: Discord application's client ID.
- `DISCORD_CLIENT_SECRET`: Discord application's client secret.
- `DISCORD_CLIENT_TOKEN`: Discord bot token.

### Optional Variables

- `TARGET_GUILD_ID`: Restricts slash commands to only generating in the provided guild.
- `LOG_LEVEL`: Log level to be used with a default of `INFO`, options are `ERROR`, `WARN`, `INFO`, `DEBUG`
- `DATABASE_URL`: Connection string for the database.
- `REDIS_HOST`: Hostname for the Redis server.
- `REDIS_PORT`: Port for the Redis server.
- `REDIS_PASSWORD`: Password for the Redis server.
- `REDIS_URL`: Connection string for Redis server, overriding above options.
- `PACKAGE_NAME`: The name of the current package running.

## Configuration File

The `/config/config.ts` file is the central place for defining application-wide configurations. This file exports a `Config` interface which contains multiple configuration options.

### Structure

- `env`: Optional string to specify the environment mode of the application.
- `logging`: Configures logging settings.
  - `level`: Optional logging level, can be `'debug'` or `'info'`.
  - `database`: Optional boolean to enable or disable database logging.
  - `console`: Optional boolean to enable or disable console logging.
  - `file`: Optional boolean to enable or disable file logging.
- `discord`: Configuration options related to Discord.
  - `colors`: Optional color settings for Discord interface.
    - `primary`, `danger`, `success`, `victory`, `warning`: String values specifying color codes.
  - `client`: `ClientOptions` for Discord client configuration.
- `cache`: Optional cache configuration.
  - `client`: Optional cache client type, can be `'redis'` or `'lru'`.
  - `create`: Optional boolean to enable or disable cache creation.
- `database`: Optional database configuration.
  - `create`: Optional boolean to enable or disable database creation.

This configuration file provides flexibility and customization for various aspects of the application. By editing this file, developers can tailor the application to fit specific needs and environments.
