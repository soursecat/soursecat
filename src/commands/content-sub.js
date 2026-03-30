import { ChannelType, SlashCommandBuilder } from 'discord.js';
import {
  addContentSubscription,
  checkNowContent,
  listContentSubscriptions,
  removeContentSubscription
} from '../features/contentNotifier.js';

export const contentSubCommand = {
  data: new SlashCommandBuilder()
    .setName('content-sub')
    .setDescription('Подписки на новый контент платформ')
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Добавить подписку')
        .addStringOption((opt) =>
          opt
            .setName('platform')
            .setDescription('Платформа')
            .setRequired(true)
            .addChoices(
              { name: 'YouTube', value: 'youtube' },
              { name: 'Twitch', value: 'twitch' },
              { name: 'TikTok (Premium)', value: 'tiktok' },
              { name: 'Trovo', value: 'trovo' },
              { name: 'VK', value: 'vk' },
              { name: 'Kick (Premium)', value: 'kick' },
              { name: 'Reddit (Premium)', value: 'reddit' }
            )
        )
        .addStringOption((opt) =>
          opt
            .setName('source')
            .setDescription('ID/логин/сабреддит или RSS URL для некоторых платформ')
            .setRequired(true)
        )
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Канал для публикаций')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
        .addRoleOption((opt) => opt.setName('role').setDescription('Роль для упоминания').setRequired(false))
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Показать подписки'))
    .addSubcommand((sub) => sub.setName('remove').setDescription('Удалить подписку').addStringOption((opt) => opt.setName('id').setDescription('ID подписки').setRequired(true)))
    .addSubcommand((sub) => sub.setName('checknow').setDescription('Проверить подписку сейчас').addStringOption((opt) => opt.setName('id').setDescription('ID подписки').setRequired(true))),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'add') return addContentSubscription(interaction);
    if (sub === 'list') return listContentSubscriptions(interaction);
    if (sub === 'remove') return removeContentSubscription(interaction);
    if (sub === 'checknow') return checkNowContent(interaction);
  }
};
