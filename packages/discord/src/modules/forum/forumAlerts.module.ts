import { createEventModule } from '@/types/EventModule';
import { every, getDb, sendTo } from '@/utils';
import DiscordClient from '@lib/discord/client';

/** Post new rows from the forum's alert table to the channel set for their group. */
async function postAlerts(client: DiscordClient) {
  const db = await getDb();
  const channels = await db.forumAlertChannel.findMany();
  const alerts = await db.forumAlert.findMany({
    where: { alerted: false, group: { in: channels.map(({ group }) => group) } },
    orderBy: { id: 'asc' },
  });

  for (const alert of alerts) {
    const { channelId, message } = channels.find(({ group }) => group === alert.group)!;

    await sendTo(client, channelId, { content: `${message}\n${alert.url}` });
    await db.forumAlert.update({ where: { id: alert.id }, data: { alerted: true } });
  }
}

export const forumAlerts = createEventModule({
  event: 'ready',
  execute: async ({ client }) => {
    every(10, () => postAlerts(client));
  },
});
