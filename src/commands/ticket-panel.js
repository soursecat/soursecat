import { SlashCommandBuilder } from 'discord.js';
import { handleTicketPanelCommand } from '../features/tickets.js';

export const ticketPanelCommand = {
  data: new SlashCommandBuilder().setName('ticket-panel').setDescription('Панель тикетов (Premium и выше)'),
  async execute(interaction) {
    return handleTicketPanelCommand(interaction);
  }
};
