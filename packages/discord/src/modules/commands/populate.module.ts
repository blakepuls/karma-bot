import { createCommandModule, createEventModule } from '@/types/EventModule';
import { SlashCommandBuilder, TextChannel } from 'discord.js';
import populateConfig from '@root/config/populate';
import { EmbedBuilder, channelMention, roleMention } from '@discordjs/builders';
import { Colors, resolveHex } from '@lib/utils';

// Generate slash command with options based off /config/populate.ts
const populateCommand = () => {
  const command = new SlashCommandBuilder()
    .setName('populate')
    .setDescription('Populate a server by pinging them.');
  const roleChoices = populateConfig.roles.map((role) => ({ name: role.name, value: role.roleId }));

  command.addStringOption((option) =>
    option
      .setName('role')
      .setDescription(`The role you want to ping`)
      .setRequired(populateConfig.roles.length > 1)
      .addChoices(...roleChoices),
  );

  return command;
};

export const populate = createCommandModule({
  command: populateCommand(),
  cooldown: {
    scope: 'channel',
    name: 'populate',
    duration: 900,
  },
  execute: async ({ client }, interaction) => {
    const choice = interaction.options.get('role')?.value;
    const role =
      populateConfig.roles.find((role) => role.roleId === choice) || populateConfig.roles[0];

    const embed = new EmbedBuilder()
      .setAuthor({
        name: 'Pinging!',
        iconURL: role.image,
      })
      .setDescription(role.message || 'Come join us!')
      .setColor(resolveHex(role.color) || Colors.Primary);

    // If there's a role.channel, send the message there.
    if (role.channelId && interaction.channelId !== role.channelId) {
      const channel = (await client.channels.fetch(role.channelId)) as TextChannel;
      await channel.send({ content: roleMention(role.roleId), embeds: [embed] });

      await interaction.reply({
        content: `Pinged ${role.name} in ${channelMention(channel.id)}`,
        ephemeral: true,
      });

      return;
    }

    await interaction.reply({ content: roleMention(role.roleId), embeds: [embed] });
  },
});
