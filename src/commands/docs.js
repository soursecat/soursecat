import { SlashCommandBuilder } from 'discord.js';
import { buildLegalDocEmbed } from '../features/legalDocs.js';

export const docsCommand = {
  data: new SlashCommandBuilder()
    .setName('docs')
    .setDescription('Юридическая документация проекта')
    .addStringOption((opt) =>
      opt
        .setName('type')
        .setDescription('Раздел документации')
        .setRequired(true)
        .addChoices(
          { name: 'Политика конфиденциальности', value: 'privacy' },
          { name: 'Публичная оферта', value: 'offer' },
          { name: 'Пользовательское соглашение', value: 'terms' },
          { name: 'Наша позиция в отношении NSFW', value: 'nsfw' }
        )
    ),
  async execute(interaction) {
    const type = interaction.options.getString('type', true);

    return interaction.reply({
      embeds: [buildLegalDocEmbed(type)],
      ephemeral: true
    });
  }
};
