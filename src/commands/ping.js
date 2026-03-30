import { SlashCommandBuilder } from 'discord.js';
import { okEmbed } from '../utils/embed.js';

export const pingCommand = {
  data: new SlashCommandBuilder().setName('ping').setDescription('Проверка доступности бота'),
  async execute(interaction) {
    return interaction.reply({
      embeds: [okEmbed('🏓 Pong', `Задержка websocket: **${interaction.client.ws.ping}ms**`)],
      ephemeral: true
    });
  }
};
