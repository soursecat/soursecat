import { SlashCommandBuilder } from 'discord.js';
import { handleTemplate } from '../features/templates.js';

export const templateCommand = {
  data: new SlashCommandBuilder()
    .setName('template')
    .setDescription('Шаблоны Discord серверов')
    .addSubcommand((sub) => sub.setName('list').setDescription('Показать шаблоны'))
    .addSubcommand((sub) =>
      sub
        .setName('apply')
        .setDescription('Применить шаблон')
        .addStringOption((opt) => opt.setName('name').setDescription('Код шаблона').setRequired(true))
    ),
  async execute(interaction) {
    return handleTemplate(interaction);
  }
};
