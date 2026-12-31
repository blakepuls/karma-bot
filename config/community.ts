import { CommunityConfig } from "../packages/lib/src/types";

const communityConfig: CommunityConfig = {
  channels: {
    rules: "805675377879547947",
    verify: "805675377879547946",
    verifyLogs: "805675377443864615",
    verifyAlts: "805675377879547944",
    donators: "805675377208197137",
  },
  roles: {
    verified: "805675373340786699",
    vip: "805675373403570211",
    communityManager: "805675373471334435",
    serverManager: "805675373471334431",
  },
  // Staff groups that /permissions can grant things to.
  groups: {
    moderator: "805675373433454637",
    admin: "805675373433454638",
    "senior-admin": "805675373433454640",
    "server-manager": "805675373471334431",
    developer: "805675373471334432",
  },
  verification: {
    captchaUrl: "https://karma-gaming.net/verify/key",
    expiresAfterMinutes: 3,
    // Accounts older than this get the verified role as soon as they join.
    trustedAccountAgeDays: 30,
  },
  vip: {
    maxDays: 3590,
    remindBeforeHours: 24,
  },
};

export default communityConfig;
