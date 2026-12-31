import DiscordClient from '@lib/discord/client';
import { getClients } from '@lib/utils';
import { GuildMember, MessageCreateOptions, TextChannel, User } from 'discord.js';

export async function getDb() {
  const { db } = await getClients();
  if (!db) throw new Error('Database client not created');
  return db;
}

export async function sendTo(
  client: DiscordClient,
  channelId: string,
  message: MessageCreateOptions,
) {
  const channel = (await client.channels.fetch(channelId)) as TextChannel;
  return channel.send(message);
}

/** Send a DM. Returns false when the user has DMs turned off. */
export async function sendDM(user: User | GuildMember, message: MessageCreateOptions) {
  try {
    await user.send(message);
    return true;
  } catch {
    return false;
  }
}

/** Find a member of the server that owns a channel, or null if they have left. */
export async function findMember(client: DiscordClient, channelId: string, userId: string) {
  const channel = (await client.channels.fetch(channelId)) as TextChannel;

  try {
    return await channel.guild.members.fetch(userId);
  } catch (error: any) {
    // 10007: Unknown Member, 10013: Unknown User
    if (error.code === 10007 || error.code === 10013) return null;
    throw error;
  }
}
