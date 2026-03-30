import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

const TEMPLATE_PRESETS = {
  gaming_hub: {
    name: 'Gaming Hub',
    categories: [
      {
        name: 'Информация',
        channels: [
          { name: 'правила', type: ChannelType.GuildText },
          { name: 'новости', type: ChannelType.GuildText }
        ]
      },
      {
        name: 'Общение',
        channels: [
          { name: 'чат', type: ChannelType.GuildText },
          { name: 'голос-1', type: ChannelType.GuildVoice }
        ]
      }
    ]
  },
  support_hub: {
    name: 'Support Hub',
    categories: [
      {
        name: 'Поддержка',
        channels: [
          { name: 'faq', type: ChannelType.GuildText },
          { name: 'тикеты', type: ChannelType.GuildText }
        ]
      }
    ]
  }
};

export async function handleTemplate(interaction) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'list') {
    const rows = Object.entries(TEMPLATE_PRESETS).map(([code, item]) => `**${code}** — ${item.name}`);
    return interaction.reply({ embeds: [infoEmbed('📦 Шаблоны серверов', rows.join('\n'))], ephemeral: true });
  }

  if (sub === 'apply') {
    const code = interaction.options.getString('name', true);
    const template = TEMPLATE_PRESETS[code];

    if (!template) {
      return interaction.reply({ embeds: [errEmbed('Шаблоны', 'Указанный шаблон не найден.')], ephemeral: true });
    }

    const canManage = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
    if (!canManage) {
      return interaction.reply({ embeds: [errEmbed('Шаблоны', 'Нужны права Manage Channels.')], ephemeral: true });
    }

    for (const category of template.categories) {
      const createdCategory = await interaction.guild.channels.create({
        name: category.name,
        type: ChannelType.GuildCategory
      });

      for (const channel of category.channels) {
        await interaction.guild.channels.create({
          name: channel.name,
          type: channel.type,
          parent: createdCategory.id
        });
      }
    }

    return interaction.reply({
      embeds: [okEmbed('✅ Шаблон применён', `На сервере развёрнут шаблон: **${template.name}**`)],
      ephemeral: true
    });
  }
}
