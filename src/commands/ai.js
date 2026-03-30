import { SlashCommandBuilder } from 'discord.js';
import { handleAI } from '../features/ai.js';

export const aiCommand = {
  data: new SlashCommandBuilder()
    .setName('ai')
    .setDescription('AI модуль')
    .addStringOption((opt) => opt.setName('prompt').setDescription('Ваш вопрос').setRequired(true)),
  async execute(interaction) {
    return handleAI(interaction);
  }
};
