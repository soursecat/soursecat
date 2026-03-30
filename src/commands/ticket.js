import { SlashCommandBuilder } from 'discord.js';
import { ticketCommandHandlers } from '../features/tickets.js';

export const ticketCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Система тикетов для бесплатного тарифа')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Создать тикет через команду')
        .addStringOption((opt) => opt.setName('topic').setDescription('Тема тикета').setRequired(true))
        .addStringOption((opt) => opt.setName('description').setDescription('Описание проблемы').setRequired(true))
    )
    .addSubcommand((sub) => sub.setName('close').setDescription('Закрыть тикет в текущем канале')),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return ticketCommandHandlers.create(interaction);
    if (sub === 'close') return ticketCommandHandlers.close(interaction);
  }
};
