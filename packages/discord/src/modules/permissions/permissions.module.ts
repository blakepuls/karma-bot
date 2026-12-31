import { createCommandModule } from '@/types/EventModule';
import { getDb, permissions } from '@/utils';
import { embeds } from '@lib/discord';
import communityConfig from '@root/config/community';
import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  SlashCommandSubcommandBuilder,
  inlineCode,
} from 'discord.js';

const EVERYONE = 'all';
const groups = Object.keys(communityConfig.groups);

const addOptions = (command: SlashCommandSubcommandBuilder) =>
  command
    .addStringOption((option) =>
      option
        .setName('permission')
        .setDescription('The permission')
        .setRequired(true)
        .addChoices(...permissions.map((name) => ({ name, value: name }))),
    )
    .addStringOption((option) =>
      option
        .setName('group')
        .setDescription('The staff group')
        .setRequired(true)
        .addChoices(...[EVERYONE, ...groups].map((name) => ({ name, value: name }))),
    );

const permissionsCommand = new SlashCommandBuilder()
  .setName('permissions')
  .setDescription('Choose what each staff group can do.')
  .addSubcommand((command) =>
    addOptions(command.setName('add').setDescription('Give a permission to a group.')),
  )
  .addSubcommand((command) =>
    addOptions(command.setName('remove').setDescription('Take a permission from a group.')),
  )
  .addSubcommand((command) =>
    command.setName('list').setDescription('Show who has which permission.'),
  );

export const managePermissions = createCommandModule({
  command: permissionsCommand,
  permission: 'permissions.manage',
  execute: async (_, baseInteraction) => {
    const interaction = baseInteraction as ChatInputCommandInteraction;
    const db = await getDb();
    const action = interaction.options.getSubcommand();

    if (action === 'list') {
      const grants = await db.permissionGrant.findMany({ orderBy: { group: 'asc' } });
      const lines = permissions.map((permission) => {
        const allowed = grants.filter((grant) => grant.permission === permission);
        return `${inlineCode(permission)}: ${allowed.map(({ group }) => group).join(', ') || 'none'}`;
      });

      await interaction.reply({
        embeds: [embeds.custom({ title: 'Permissions', message: lines.join('\n') })],
        ephemeral: true,
      });
      return;
    }

    const permission = interaction.options.getString('permission', true);
    const choice = interaction.options.getString('group', true);
    const targets = choice === EVERYONE ? groups : [choice];

    if (action === 'add') {
      await db.$transaction(
        targets.map((group) =>
          db.permissionGrant.upsert({
            where: { permission_group: { permission, group } },
            create: { permission, group },
            update: {},
          }),
        ),
      );
    } else {
      await db.permissionGrant.deleteMany({ where: { permission, group: { in: targets } } });
    }

    const done = action === 'add' ? 'Gave' : 'Took';
    const direction = action === 'add' ? 'to' : 'from';
    await interaction.reply({
      embeds: [
        embeds.success(`${done} ${inlineCode(permission)} ${direction} ${targets.join(', ')}.`),
      ],
      ephemeral: true,
    });
  },
});
