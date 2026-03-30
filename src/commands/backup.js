import { SlashCommandBuilder } from 'discord.js';
import { createBackup, deleteBackup, listBackups, loadBackup } from '../features/backup.js';

export const backupCommand = {
  data: new SlashCommandBuilder()
    .setName('backup')
    .setDescription('Система бэкапов сервера (аналог Xenon)')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Создать бэкап сервера')
        .addStringOption((opt) => opt.setName('name').setDescription('Название бэкапа').setRequired(true))
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Список бэкапов'))
    .addSubcommand((sub) =>
      sub
        .setName('load')
        .setDescription('Восстановить бэкап на сервер')
        .addStringOption((opt) => opt.setName('id').setDescription('ID бэкапа').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Удалить бэкап')
        .addStringOption((opt) => opt.setName('id').setDescription('ID бэкапа').setRequired(true))
    ),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return createBackup(interaction);
    if (sub === 'list') return listBackups(interaction);
    if (sub === 'load') return loadBackup(interaction);
    if (sub === 'delete') return deleteBackup(interaction);
  }
};
