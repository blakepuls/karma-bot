import { createButtonModule, createCommandModule, createEventModule } from '@/types/EventModule';
import { createState } from '@/types';
import { every, findMember, getDb, sendDM, sendTo } from '@/utils';
import DiscordClient from '@lib/discord/client';
import { embeds } from '@lib/discord';
import communityConfig from '@root/config/community';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  GuildMember,
  SlashCommandBuilder,
  roleMention,
  time,
  userMention,
} from 'discord.js';

const { channels, roles, vip } = communityConfig;

const DAY = 86_400_000;
const unitDays = { days: 1, months: 30, years: 365 };

const vipCommand = new SlashCommandBuilder()
  .setName('vip')
  .setDescription('Manage VIP members.')
  .addSubcommand((command) =>
    command
      .setName('add')
      .setDescription('Give someone VIP, or replace the time they have left.')
      .addUserOption((option) =>
        option.setName('member').setDescription('Who to give VIP to').setRequired(true),
      )
      .addIntegerOption((option) =>
        option
          .setName('length')
          .setDescription('How long it lasts')
          .setMinValue(1)
          .setMaxValue(vip.maxDays)
          .setRequired(true),
      )
      .addStringOption((option) =>
        option
          .setName('unit')
          .setDescription('Days, months or years')
          .setRequired(true)
          .addChoices(...Object.keys(unitDays).map((unit) => ({ name: unit, value: unit }))),
      ),
  )
  .addSubcommand((command) =>
    command
      .setName('remove')
      .setDescription("Take away someone's VIP.")
      .addUserOption((option) =>
        option.setName('member').setDescription('Who to take VIP from').setRequired(true),
      ),
  );

const confirmButton = new ButtonBuilder()
  .setCustomId('vip-confirm')
  .setLabel('Give VIP')
  .setStyle(ButtonStyle.Success);

const cancelButton = new ButtonBuilder()
  .setCustomId('vip-cancel')
  .setLabel('Cancel')
  .setStyle(ButtonStyle.Secondary);

const vipRequest = createState({ schema: 'vipRequest', scope: 'user', expires: 60 });

export const vipManage = createCommandModule({
  command: vipCommand,
  permission: 'vip.manage',
  state: vipRequest,
  execute: async ({ state }, baseInteraction) => {
    const interaction = baseInteraction as ChatInputCommandInteraction;
    const member = interaction.options.getMember('member') as GuildMember | null;

    if (!member) {
      await interaction.reply({
        embeds: [embeds.error('That user is not in this server.')],
        ephemeral: true,
      });
      return;
    }

    if (interaction.options.getSubcommand() === 'remove') {
      const db = await getDb();
      await member.roles.remove(roles.vip);
      await db.member.updateMany({
        where: { id: member.id },
        data: { vipExpiresAt: null, vipReminded: false },
      });
      await interaction.reply({
        embeds: [embeds.success(`Removed VIP from ${userMention(member.id)}.`)],
        ephemeral: true,
      });
      return;
    }

    const unit = interaction.options.getString('unit', true) as keyof typeof unitDays;
    const days = Math.min(
      interaction.options.getInteger('length', true) * unitDays[unit],
      vip.maxDays,
    );
    const until = new Date(Date.now() + days * DAY);

    await state.set({ targetId: member.id, vipUntil: until.getTime() });
    await interaction.reply({
      embeds: [
        embeds.warn(
          `Give ${userMention(member.id)} VIP for ${days} days? It would end ${time(until, 'f')}.`,
        ),
      ],
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(confirmButton, cancelButton),
      ],
      ephemeral: true,
    });
  },
});

export const vipConfirm = createButtonModule({
  button: confirmButton,
  permission: 'vip.manage',
  state: vipRequest,
  execute: async ({ state }, interaction) => {
    if (!state.targetId || !state.vipUntil) {
      await interaction.update({
        embeds: [embeds.error('This request has expired. Run the command again.')],
        components: [],
      });
      return;
    }

    const member = await interaction.guild!.members.fetch(state.targetId);
    const vipExpiresAt = new Date(state.vipUntil);
    const grant = { username: member.user.username, vipExpiresAt, vipReminded: false };

    const db = await getDb();
    await db.member.upsert({
      where: { id: member.id },
      create: {
        id: member.id,
        accountCreatedAt: member.user.createdAt,
        joinedAt: member.joinedAt,
        ...grant,
      },
      update: grant,
    });
    await member.roles.add(roles.vip);
    await state.end();

    await interaction.update({
      embeds: [
        embeds.success(`${userMention(member.id)} has VIP until ${time(vipExpiresAt, 'f')}.`),
      ],
      components: [],
    });
  },
});

export const vipCancel = createButtonModule({
  button: cancelButton,
  state: vipRequest,
  execute: async ({ state }, interaction) => {
    await state.end();
    await interaction.update({ embeds: [embeds.error('Cancelled.')], components: [] });
  },
});

async function remindExpiring(client: DiscordClient) {
  const db = await getDb();
  const now = Date.now();
  const expiring = await db.member.findMany({
    where: {
      vipReminded: false,
      vipExpiresAt: { gt: new Date(now), lt: new Date(now + vip.remindBeforeHours * 3_600_000) },
    },
  });

  for (const row of expiring) {
    const member = await findMember(client, channels.donators, row.id);
    if (member) {
      await sendDM(member, {
        embeds: [embeds.warn(`Your Karma Gaming VIP ends ${time(row.vipExpiresAt!, 'R')}.`)],
      });
    }
    await db.member.update({ where: { id: row.id }, data: { vipReminded: true } });
  }
}

async function removeExpired(client: DiscordClient) {
  const db = await getDb();
  const expired = await db.member.findMany({ where: { vipExpiresAt: { lte: new Date() } } });

  for (const row of expired) {
    const member = await findMember(client, channels.donators, row.id);
    if (member) await member.roles.remove(roles.vip);

    // Clear the date only once the role is gone, so a failed attempt is tried again.
    await db.member.update({
      where: { id: row.id },
      data: { vipExpiresAt: null, vipReminded: false },
    });

    if (member) {
      await sendDM(member, { embeds: [embeds.warn('Your Karma Gaming VIP has expired.')] });
    }
    await sendTo(client, channels.donators, {
      content: roleMention(roles.communityManager),
      embeds: [
        embeds.warn(`VIP expired for ${userMention(row.id)} on ${time(row.vipExpiresAt!, 'f')}.`),
      ],
    });
  }
}

export const vipLoop = createEventModule({
  event: 'ready',
  execute: async ({ client }) => {
    every(180, async () => {
      await remindExpiring(client);
      await removeExpired(client);
    });
  },
});
