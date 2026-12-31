import {
  ClientOptions,
  EmbedAuthorOptions,
  EmbedFooterOptions,
} from 'discord.js';

export interface Config {
  env?: string;
  logging: Partial<{
    level: 'info' | 'error' | 'debug';
    format: 'json' | 'text';
    file: boolean;
  }>;
  colors?: Partial<{
    primary: string;
    danger: string;
    success: string;
    victory: string;
    warning: string;
  }>;
  discord: { client: ClientOptions };
  cache?: {
    client?: 'redis' | 'lru';
    create?: boolean;
  };
  database?: {
    create?: boolean;
  };
}

export interface PopulateConfig {
  roles: {
    name: string;
    roleId: string;
    message?: string;
    channelId?: string;
    color?: string;
    image?: string;
    /** Minutes before this role can be pinged again. 15 if not set. */
    cooldownMinutes?: number;
  }[];
}

interface ServerEntry {
  name: string;
  footer?: string;
  queryHost?: string;
}

export interface DashboardConfig {
  channelId?: string;
  title?: EmbedAuthorOptions;
  image?: string;
  description?: string;
  footer?: EmbedFooterOptions;
  servers: ServerEntry[];
}

declare const config: Config;

export interface CommunityConfig {
  channels: {
    rules: string;
    verify: string;
    verifyLogs: string;
    verifyAlts: string;
    donators: string;
  };
  roles: {
    verified: string;
    vip: string;
    communityManager: string;
    serverManager: string;
  };
  /** Staff group name to role ID. */
  groups: Record<string, string>;
  verification: {
    captchaUrl: string;
    expiresAfterMinutes: number;
    trustedAccountAgeDays: number;
  };
  vip: {
    maxDays: number;
    remindBeforeHours: number;
  };
}
