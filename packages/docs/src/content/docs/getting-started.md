---
title: Getting Started
description: Learn how to get started with this template and explore its features.
---

## Setup Project

### Installation

Begin by cloning the repository:

```sh
git clone github.com/blakepuls/karma-bot
```

Next, install the dependencies using yarn:

```sh
yarn install
```

### Configuration

Before the project can be ran, you'll need to configure some necessary environment variables. Inside the `/config` directory, create a `.env.development` for development or `.env.production` for production environments.
The bot requires the following environment variables:

- `DISCORD_CLIENT_ID`: Discord application's client ID.
- `DISCORD_CLIENT_SECRET`: Discord application's client secret.
- `DISCORD_CLIENT_TOKEN`: Discord bot token.

To learn more about configuring the project, including details on Redis, database, and bot client options, view [Configuration](#).

### Running the Bot

With the environment variables set, start your bot using yarn:

For development:

```sh
yarn dev
```

For production:

```sh
yarn start
```

For more info on additional commands, view [Package Commands](#)
