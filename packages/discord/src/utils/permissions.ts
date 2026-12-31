import communityConfig from '@root/config/community';
import { GuildMember, PermissionFlagsBits } from 'discord.js';
import { getDb } from './discord';

export const permissions = ['vip.manage', 'permissions.manage'] as const;
export type Permission = (typeof permissions)[number];

/**
 * Check whether one of a member's staff groups has been granted a permission.
 * Server administrators always pass, so there is someone who can grant the first one.
 */
export async function hasPermission(member: GuildMember, permission: Permission) {
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  const groups = Object.entries(communityConfig.groups)
    .filter(([, roleId]) => member.roles.cache.has(roleId))
    .map(([group]) => group);
  if (!groups.length) return false;

  const db = await getDb();
  const grants = await db.permissionGrant.count({ where: { permission, group: { in: groups } } });
  return grants > 0;
}
