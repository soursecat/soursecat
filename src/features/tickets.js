import {
  ActionRowBuilder,
  ChannelType,
  ModalBuilder,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';
import { Ticket } from '../db/models/Ticket.js';
import { GuildConfig } from '../db/models/GuildConfig.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

const TICKET_SELECT_ID = 'ticket_topic_select';
const TICKET_MODAL_ID = 'ticket_create_modal';

async function getTier(guildId) {
  const cfg = await GuildConfig.findOne({ guildId });
  return cfg?.subscriptionTier || 'free';
}

function isPremiumOrHigher(tier) {
  return tier === 'premium' || tier === 'partner';
}

async function createTicketChannel({ guild, creatorId, topic, description, language = 'ru' }) {
  const safeTopic = topic.toLowerCase().replace(/[^a-zа-я0-9\-]+/gi, '-').slice(0, 30);
  const channelName = `ticket-${safeTopic}-${creatorId.slice(-4)}`;

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    permissionOverwrites: [
      {
        id: guild.roles.everyone.id,
        deny: [PermissionFlagsBits.ViewChannel]
      },
      {
        id: creatorId,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
      },
      {
        id: guild.members.me.id,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels]
      }
    ]
  });

  const ticket = await Ticket.create({
    guildId: guild.id,
    channelId: channel.id,
    creatorId,
    topic,
    description,
    language,
    status: 'open'
  });

  await channel.send({
    embeds: [
      infoEmbed(
        '🎫 Тикет открыт',
        `Тема: **${ticket.topic}**\nАвтор: <@${creatorId}>\nОписание:\n${ticket.description}\n\nДля закрытия используйте \`/ticket close\`.`
      )
    ]
  });

  return { ticket, channel };
}

export const ticketCommandHandlers = {
  async create(interaction) {
    const topic = interaction.options.getString('topic', true);
    const description = interaction.options.getString('description', true);

    const { channel } = await createTicketChannel({
      guild: interaction.guild,
      creatorId: interaction.user.id,
      topic,
      description,
      language: 'ru'
    });

    return interaction.reply({
      embeds: [okEmbed('Тикет создан', `Канал тикета: ${channel}.`)],
      ephemeral: true
    });
  },

  async close(interaction) {
    const channelId = interaction.channelId;
    const ticket = await Ticket.findOne({ guildId: interaction.guildId, channelId, status: 'open' });

    if (!ticket) {
      return interaction.reply({ embeds: [errEmbed('Тикеты', 'Открытый тикет в этом канале не найден.')], ephemeral: true });
    }

    ticket.status = 'closed';
    ticket.closedBy = interaction.user.id;
    await ticket.save();

    await interaction.channel.send({ embeds: [okEmbed('Тикет закрыт', `Закрыл: <@${interaction.user.id}>`)] });
    await interaction.channel.permissionOverwrites.edit(ticket.creatorId, { ViewChannel: false });

    return interaction.reply({ embeds: [okEmbed('Готово', 'Тикет успешно закрыт.')], ephemeral: true });
  }
};

export async function handleTicketPanelCommand(interaction) {
  const tier = await getTier(interaction.guildId);
  if (!isPremiumOrHigher(tier)) {
    return interaction.reply({
      embeds: [errEmbed('Тикеты', 'Панель тикетов доступна только для Premium и Partner. Для Free используйте `/ticket create`.')],
      ephemeral: true
    });
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId(TICKET_SELECT_ID)
    .setPlaceholder('Выберите тему тикета')
    .addOptions(
      { label: 'Bug error', value: 'bug_error', description: 'Ошибка в работе бота' },
      { label: 'Bot partnership', value: 'bot_partnership', description: 'Партнёрство с ботом' },
      { label: 'Suggest improvement', value: 'suggest_improvement', description: 'Предложение по улучшению' },
      { label: 'Complaint on member', value: 'member_complaint', description: 'Жалоба на участника' },
      { label: 'Complaint on administration', value: 'admin_complaint', description: 'Жалоба на администрацию' }
    );

  return interaction.reply({
    embeds: [infoEmbed('Панель тикетов', 'Выберите тему через меню. После выбора откроется диалоговое окно.')],
    components: [new ActionRowBuilder().addComponents(select)],
    ephemeral: true
  });
}

export async function handleTicketSelect(interaction) {
  const [topic] = interaction.values;

  const modal = new ModalBuilder().setCustomId(`${TICKET_MODAL_ID}:${topic}`).setTitle('Создание тикета');
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('description')
        .setLabel('Опишите проблему или запрос')
        .setStyle(TextInputStyle.Paragraph)
        .setMinLength(10)
        .setMaxLength(1000)
        .setRequired(true)
    )
  );

  return interaction.showModal(modal);
}

export async function handleTicketModal(interaction) {
  const [, topic] = interaction.customId.split(':');
  const description = interaction.fields.getTextInputValue('description').trim();

  const { channel } = await createTicketChannel({
    guild: interaction.guild,
    creatorId: interaction.user.id,
    topic,
    description,
    language: 'ru'
  });

  return interaction.reply({
    embeds: [okEmbed('Тикет создан', `Ваш тикет открыт: ${channel}`)],
    ephemeral: true
  });
}

export function isTicketSelectId(customId) {
  return customId === TICKET_SELECT_ID;
}

export function isTicketModalId(customId) {
  return customId.startsWith(`${TICKET_MODAL_ID}:`);
}
