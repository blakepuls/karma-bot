# Karma Bot

The Discord bot for [Karma Gaming](https://karma-gaming.net/), a network of game servers. It verifies new members, keeps track of VIP, and shows who is playing on each server.

I first wrote it in JavaScript in early 2021. This version is a rebuild in TypeScript, on a bot framework I made later. The original replied to `!` commands and emoji reactions, and this one uses slash commands and buttons.

## What it does

- **Verification.** New members press a button and get a private link to a captcha. When they finish it, the bot gives them the verified role. Accounts more than 30 days old get the role as soon as they join.
- **Alt detection.** If someone verifies from the same address as another account, staff get a message listing the accounts.
- **VIP.** `/vip add` gives someone VIP for a set time, after a confirmation. The bot sends them a reminder a day before it ends, then takes the role away and tells staff.
- **Server board.** One message lists every game server with its map and player count, and is edited every ten seconds.
- **Role pings.** `/populate` pings a role to ask people to come and play. Each role has its own message, channel and cooldown, which is 15 minutes unless you change it.
- **Forum alerts.** New rows in the forum's alert table are posted to the channel for their group.
- **Permissions.** `/permissions` chooses which staff groups can use which commands. Server administrators can always use everything.

## How it's laid out

- `packages/discord`: the bot. Each feature is a `.module.ts` file in `src/modules`, found at startup.
- `packages/lib`: the database, cache, logging and Discord client.
- `packages/docs`: a guide to the module and state system.
- `config`: channels, roles, game servers and other settings.

Permissions and cooldowns are options on a module, and the bot checks them before the module runs:

```ts
export const vipConfirm = createButtonModule({
  button: confirmButton,
  permission: 'vip.manage',
  state: vipRequest,
  execute: async ({ state }, interaction) => {
    // ...
  },
});
```

## Running it

You need Node.js, Yarn, a Postgres database, and a Discord bot with the Server Members intent turned on.

1. Run `yarn install`.
2. Copy `config/.env.example` to `config/.env.development` and fill it in.
3. Set your channels, roles and servers in `config/community.ts`, `config/dashboard.ts` and `config/populate.ts`.
4. Set `DATABASE_URL` in your shell too, since Prisma's command line doesn't read the `config` folder. Then run `yarn prisma:push` to create the tables.
5. Run `yarn discord:dev`.

## The captcha page and forum

These are separate from the bot and share its database.

The captcha page is not in this repo. The last part of its link is `Member.verifyKey`. When the captcha is solved and `verifyExpiresAt` hasn't passed, the page should set `verifiedAt` to the current time and `ipHash` to a keyed hash of the visitor's address. The bot checks for finished requests every three seconds.

The forum adds a row to `ForumAlert` with a `group` and `url`. The channel and message for each group are in `ForumAlertChannel`.
