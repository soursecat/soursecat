import { SlashCommandBuilder } from 'discord.js';
import { ServerListing } from '../db/models/ServerListing.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

function clampRating(value) {
  return Math.max(-100, Math.min(100, value));
}

export const monitorCommand = {
  data: new SlashCommandBuilder()
    .setName('monitor')
    .setDescription('Мониторинг Discord-серверов')
    .addSubcommand((sub) =>
      sub
        .setName('publish')
        .setDescription('Опубликовать или обновить сервер в мониторинге')
        .addStringOption((opt) => opt.setName('description').setDescription('Описание сервера').setRequired(true))
        .addStringOption((opt) => opt.setName('banner_url').setDescription('URL баннера сервера').setRequired(false))
    )
    .addSubcommand((sub) => sub.setName('view').setDescription('Посмотреть карточку текущего сервера'))
    .addSubcommand((sub) =>
      sub
        .setName('rate')
        .setDescription('Оценить сервер')
        .addIntegerOption((opt) => opt.setName('value').setDescription('Только +1 или -1').setRequired(true).setMinValue(-1).setMaxValue(1))
    )
    .addSubcommand((sub) =>
      sub
        .setName('comment')
        .setDescription('Оставить комментарий о сервере')
        .addStringOption((opt) => opt.setName('text').setDescription('Комментарий').setRequired(true).setMaxLength(500))
    )
    .addSubcommand((sub) =>
      sub
        .setName('boost')
        .setDescription('Купить буст мониторинга')
        .addIntegerOption((opt) => opt.setName('count').setDescription('Количество бустов').setRequired(true).setMinValue(1).setMaxValue(10))
    ),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'publish') {
      const description = interaction.options.getString('description', true);
      const bannerUrl = interaction.options.getString('banner_url');
      const guild = interaction.guild;

      const doc = await ServerListing.findOneAndUpdate(
        { guildId: guild.id },
        {
          $set: {
            ownerId: guild.ownerId,
            name: guild.name,
            avatarUrl: guild.iconURL({ extension: 'png', size: 1024 }),
            bannerUrl: bannerUrl || guild.bannerURL({ extension: 'png', size: 1024 }),
            description
          }
        },
        { upsert: true, new: true }
      );

      return interaction.reply({ embeds: [okEmbed('Мониторинг', `Сервер **${doc.name}** опубликован в мониторинге.`)], ephemeral: true });
    }

    const doc = await ServerListing.findOne({ guildId: interaction.guildId });
    if (!doc) {
      return interaction.reply({ embeds: [errEmbed('Мониторинг', 'Сервер ещё не опубликован. Используйте `/monitor publish`.')], ephemeral: true });
    }

    if (sub === 'view') {
      const embed = infoEmbed(
        `📡 ${doc.name}`,
        `${doc.description}\n\nРейтинг: **${doc.rating}**\nБусты: **${doc.boostLevel}**\nКомментариев: **${doc.comments.length}**`
      );
      if (doc.avatarUrl) embed.setThumbnail(doc.avatarUrl);
      if (doc.bannerUrl) embed.setImage(doc.bannerUrl);
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'rate') {
      const value = interaction.options.getInteger('value', true);
      doc.rating = clampRating(doc.rating + value);
      await doc.save();
      return interaction.reply({ embeds: [okEmbed('Рейтинг обновлён', `Новый рейтинг сервера: **${doc.rating}**.`)], ephemeral: true });
    }

    if (sub === 'comment') {
      const text = interaction.options.getString('text', true);
      doc.comments.push({ userId: interaction.user.id, text });
      await doc.save();
      return interaction.reply({ embeds: [okEmbed('Комментарий', 'Комментарий добавлен в карточку сервера.')], ephemeral: true });
    }

    if (sub === 'boost') {
      const count = interaction.options.getInteger('count', true);
      doc.boostLevel = Math.min(100, doc.boostLevel + count);
      await doc.save();
      return interaction.reply({ embeds: [okEmbed('Бусты', `Для сервера применено бустов: **${count}**. Текущий уровень: **${doc.boostLevel}**.`)] });
    }
  }
};
