import { createEventModule } from '@/types/EventModule';
import { EmbedAuthorOptions, EmbedBuilder, EmbedFooterOptions } from '@discordjs/builders';
import { ActivityType, EmbedField, TextChannel } from 'discord.js';
import Gamedig from 'gamedig';
import dashboardConfig from '@root/config/dashboard';
import { Colors, log } from '@lib/utils';

interface ServerStatus {
  map?: string;
  players?: number;
  maxplayers?: number;
}

async function queryServer(queryHost: string): Promise<ServerStatus | null> {
  try {
    const serverStatus = await Gamedig.query({
      type: 'csgo',
      host: queryHost.split(':')[0],
      port: parseInt(queryHost.split(':')[1]),
    });

    return {
      map: serverStatus.map,
      players: serverStatus.players.length,
      maxplayers: serverStatus.maxplayers,
    };
  } catch (error: any) {
    log.debug('Failed to query server: ' + queryHost);
    return null;
  }
}

function formatFields(fields: EmbedField[], columns: 1 | 2 | 3): EmbedField[] {
  if (columns === 1) return fields.map((field) => ({ ...field, inline: false }));
  if (columns === 3) return fields.map((field) => ({ ...field, inline: true }));
  // If columns is 2, we'll add an invisible field after every 2nd field. The pattern is xoxxoxxox
  if (columns === 2) {
    const formattedFields: EmbedField[] = [];
    fields.forEach((field, index) => {
      formattedFields.push({ ...field, inline: true });
      // Insert an invisible field after the 1st, 3rd, 5th field, etc.
      if (index === 0 || (index % 2 === 0 && index < fields.length - 1)) {
        formattedFields.push({ name: '\u200B', value: '\u200B', inline: true });
      }
    });
    return formattedFields;
  }
  return [];
}

const serverStatuses: ServerStatus[] = [];
var queryIndex = 0;

export const dashboard = createEventModule({
  event: 'ready',
  execute: async ({ client }) => {
    await updateDashboard();

    setInterval(async () => {
      await updateDashboard();
    }, 1000 * 10);
    async function updateDashboard() {
      const dashboardEmbed = new EmbedBuilder().setTimestamp().setColor(Colors.Primary);
      dashboardConfig.image && dashboardEmbed.setImage(dashboardConfig.image);
      dashboardConfig.title && dashboardEmbed.setAuthor(dashboardConfig.title);
      dashboardConfig.description && dashboardEmbed.setDescription(dashboardConfig.description);
      dashboardConfig.footer && dashboardEmbed.setFooter(dashboardConfig.footer);

      const fields: EmbedField[] = [];
      const totalServers = dashboardConfig.servers.length;

      // Query server based on the query index and populate the fields array
      for (let i = 0; i < totalServers; i++) {
        const server = dashboardConfig.servers[i];
        let serverStatus: ServerStatus | null = serverStatuses[i];

        // If i is the query index, query the server
        if (i === queryIndex && server.queryHost) {
          // Query server via steam api
          serverStatus = await queryServer(server.queryHost);
          if (serverStatus) serverStatuses[i] = serverStatus;
        }

        var value = server.footer;

        if (!serverStatus && server.queryHost) {
          value = `Loading...`;
        }

        if (serverStatus) {
          value = `Players: **${serverStatus?.players}/${serverStatus?.maxplayers}**\nMap: **${serverStatus?.map}**\n${server.footer}`;
        }

        // Shorten the value if it's too long
        if (value && value.length > 1024) value = value.substring(0, 1024);

        fields.push({
          name: server.name,
          value: value || 'N/A',
          inline: true,
        });
      }

      queryIndex = (queryIndex + 1) % totalServers;

      const embeds = [];
      if (totalServers <= 24) {
        if (totalServers <= 14) dashboardEmbed.addFields(formatFields(fields, 2));
        else dashboardEmbed.addFields(formatFields(fields, 3));
        embeds.push(dashboardEmbed);
      }

      if (totalServers > 24) {
        dashboardEmbed.addFields(formatFields(fields.slice(0, 24), 3));
        embeds.push(dashboardEmbed);
        for (let i = 24; i < totalServers; i += 24) {
          const childFields = fields.slice(i, i + 24);
          const childEmbed = new EmbedBuilder().setTimestamp().setColor(Colors.Primary);
          dashboardConfig.image && childEmbed.setImage(dashboardConfig.image);
          dashboardConfig.title && childEmbed.setAuthor(dashboardConfig.title);
          dashboardConfig.description && childEmbed.setDescription(dashboardConfig.description);
          dashboardConfig.footer && childEmbed.setFooter(dashboardConfig.footer);
          childEmbed.addFields(formatFields(childFields, 3));
          embeds.push(childEmbed);
        }
      }

      const totalPlayers = serverStatuses.reduce(
        (total, status) => total + (status?.players || 0),
        0,
      );

      if (totalPlayers > 0) {
        dashboardEmbed.setFooter({ text: `Total Players: ${totalPlayers}` });
        client.user?.setActivity({
          name: `${totalPlayers} Players`,
          type: ActivityType.Watching,
        });
      }

      if (!dashboardConfig.channelId) return;

      // Get last message bot sent in the channel, if it exists then edit it, otherwise send a new message
      const channel = (await client.channels.fetch(dashboardConfig.channelId)) as TextChannel;
      const messages = await channel.messages.fetch({ limit: 10 });
      const lastMessage = messages.find((message) => message.author.id === client.user?.id);

      if (lastMessage) {
        await lastMessage.edit({ embeds: embeds });
        return;
      }

      await channel.send({ embeds: embeds });
    }
  },
});
