import { Partials, IntentsBitField } from "discord.js";
import { Config } from "../packages/lib/src/types";
const { Flags: Intents } = IntentsBitField;

const config: Config = {
  logging: {
    format: "text",
    level: "debug",
    file: true,
  },
  colors: {
    primary: "#551bc5",
    danger: "#ff0000",
    success: "#32a852",
    victory: "#ffcc00",
    warning: "#FF5F15",
  },
  discord: {
    client: {
      intents: [Intents.Guilds, Intents.GuildMembers, Intents.GuildMessages],
      partials: [
        Partials.Channel,
        Partials.GuildMember,
        Partials.Message,
        Partials.Reaction,
        Partials.User,
      ],
    },
  },
  cache: {
    client: "lru",
    create: true,
  },
  database: {
    create: true,
  },
};

export default config;
