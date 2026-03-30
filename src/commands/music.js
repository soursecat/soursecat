import { SlashCommandBuilder } from 'discord.js';
import { handleMusic } from '../features/music.js';

export const musicCommand = {
  data: new SlashCommandBuilder()
    .setName('music')
    .setDescription('Музыкальный модуль')
    .addSubcommand((sub) => sub.setName('play').setDescription('Добавить трек в очередь').addStringOption((opt) => opt.setName('query').setDescription('Название или ссылка').setRequired(true)))
    .addSubcommand((sub) => sub.setName('skip').setDescription('Пропустить текущий трек'))
    .addSubcommand((sub) => sub.setName('stop').setDescription('Остановить музыку'))
    .addSubcommand((sub) => sub.setName('queue').setDescription('Показать очередь')),
  async execute(interaction) {
    return handleMusic(interaction);
  }
};
