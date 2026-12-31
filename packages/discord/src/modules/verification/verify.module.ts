import { randomUUID } from 'crypto';
import { createButtonModule, createEventModule } from '@/types/EventModule';
import { every, findMember, getDb, sendDM, sendTo } from '@/utils';
import DiscordClient from '@lib/discord/client';
import { embeds } from '@lib/discord';
import communityConfig from '@root/config/community';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  GuildMember,
  TextChannel,
  channelMention,
  roleMention,
  time,
  userMention,
} from 'discord.js';

const { channels, roles, verification } = communityConfig;

const verifyButton = new ButtonBuilder()
  .setCustomId('verify')
  .setLabel('Verify')
  .setStyle(ButtonStyle.Success);

async function logVerified(client: DiscordClient, member: GuildMember) {
  await sendTo(client, channels.verifyLogs, {
    embeds: [
      embeds.success(
        `Verified: ${userMention(member.id)}, account created ${time(member.user.createdAt, 'R')}`,
      ),
    ],
  });
}

/** Tell staff about other accounts that verified from the same address. */
async function reportAlts(client: DiscordClient, member: GuildMember, ipHash: string) {
  const db = await getDb();
  const alts = await db.member.findMany({
    where: { ipHash, id: { not: member.id } },
    orderBy: { accountCreatedAt: 'desc' },
    take: 20,
  });
  if (!alts.length) return;

  const lines = alts.map(
    (alt) => `${userMention(alt.id)}, account created ${time(alt.accountCreatedAt, 'R')}`,
  );

  await sendTo(client, channels.verifyAlts, {
    content: roleMention(roles.serverManager),
    embeds: [
      embeds.custom({
        title: 'Detected alts',
        message: `Account: ${userMention(member.id)}, created ${time(
          member.user.createdAt,
          'R',
        )}\n\n${lines.join('\n')}`,
      }),
    ],
  });
}

/** Give the role to everyone who has finished the captcha since the last check. */
async function completeVerifications(client: DiscordClient) {
  const db = await getDb();
  const finished = await db.member.findMany({
    where: { verifyKey: { not: null }, verifiedAt: { not: null } },
  });

  for (const row of finished) {
    const member = await findMember(client, channels.verify, row.id);

    if (member) await member.roles.add(roles.verified);
    // Clear the key only once the role is on, so a failed attempt is tried again.
    await db.member.update({
      where: { id: row.id },
      data: { verifyKey: null, verifyExpiresAt: null },
    });
    if (!member) continue;

    await sendDM(member, { embeds: [embeds.success("You're verified. Welcome to Karma Gaming!")] });
    await logVerified(client, member);
    if (row.ipHash) await reportAlts(client, member, row.ipHash);
  }
}

async function expireVerifications(client: DiscordClient) {
  const db = await getDb();
  const expired = await db.member.findMany({
    where: { verifyKey: { not: null }, verifiedAt: null, verifyExpiresAt: { lt: new Date() } },
  });

  for (const row of expired) {
    // Match on the key and verifiedAt again, in case the captcha was finished just now.
    const { count } = await db.member.updateMany({
      where: { id: row.id, verifyKey: row.verifyKey, verifiedAt: null },
      data: { verifyKey: null, verifyExpiresAt: null },
    });
    if (!count) continue;

    const member = await findMember(client, channels.verify, row.id);
    if (member) {
      await sendDM(member, { embeds: [embeds.error('Your verification request has expired.')] });
    }
  }
}

export const verifyPanel = createEventModule({
  event: 'ready',
  execute: async ({ client }) => {
    const channel = (await client.channels.fetch(channels.verify)) as TextChannel;
    const messages = await channel.messages.fetch({ limit: 10 });
    const posted = messages.some(
      (message) => message.author.id === client.user?.id && message.components.length > 0,
    );
    if (posted) return;

    await channel.send({
      embeds: [
        embeds.custom({
          title: 'Account Verification',
          message: `Welcome to [Karma Gaming](https://karma-gaming.net/)! Make sure to read ${channelMention(
            channels.rules,
          )}.\nIf you have any problems, reach out to a ${roleMention(
            roles.serverManager,
          )}.\n\nPress the button below to verify your account.`,
        }),
      ],
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(verifyButton)],
    });
  },
});

export const verificationLoop = createEventModule({
  event: 'ready',
  execute: async ({ client }) => {
    every(3, async () => {
      await completeVerifications(client);
      await expireVerifications(client);
    });
  },
});

export const verify = createButtonModule({
  button: verifyButton,
  execute: async (_, interaction) => {
    const member = interaction.member as GuildMember;

    if (member.roles.cache.has(roles.verified)) {
      await interaction.reply({
        embeds: [embeds.success("You're already verified.")],
        ephemeral: true,
      });
      return;
    }

    const db = await getDb();
    const verifyKey = randomUUID();
    const request = {
      username: interaction.user.username,
      verifyKey,
      verifyExpiresAt: new Date(Date.now() + verification.expiresAfterMinutes * 60_000),
      verifiedAt: null,
    };

    await db.member.upsert({
      where: { id: interaction.user.id },
      create: {
        id: interaction.user.id,
        accountCreatedAt: interaction.user.createdAt,
        joinedAt: member.joinedAt,
        ...request,
      },
      update: request,
    });

    await interaction.reply({
      embeds: [
        embeds.custom({
          title: 'Account Verification',
          message: `Complete the captcha to get access to the server. The link expires ${time(
            request.verifyExpiresAt,
            'R',
          )}.\n${verification.captchaUrl}/${verifyKey}`,
        }),
      ],
      ephemeral: true,
    });
  },
});

export const memberJoin = createEventModule({
  event: 'guildMemberAdd',
  execute: async ({ client }, member) => {
    const db = await getDb();
    const joined = { username: member.user.username, joinedAt: new Date() };

    await db.member.upsert({
      where: { id: member.id },
      create: { id: member.id, accountCreatedAt: member.user.createdAt, ...joined },
      update: joined,
    });

    const ageInDays = (Date.now() - member.user.createdTimestamp) / 86_400_000;
    if (ageInDays > verification.trustedAccountAgeDays) {
      await member.roles.add(roles.verified);
      await logVerified(client, member as GuildMember);
    }
  },
});

export const memberLeave = createEventModule({
  event: 'guildMemberRemove',
  execute: async (_, member) => {
    const db = await getDb();
    // Anyone who comes back has to verify again.
    const reset = { verifyKey: null, verifyExpiresAt: null, verifiedAt: null };

    await db.member.upsert({
      where: { id: member.id },
      create: {
        id: member.id,
        username: member.user.username,
        accountCreatedAt: member.user.createdAt,
        leftCount: 1,
      },
      update: { ...reset, leftCount: { increment: 1 } },
    });
  },
});
