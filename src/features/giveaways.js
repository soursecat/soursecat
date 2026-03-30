import { ActionRowBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder } from 'discord.js';
import { Giveaway } from '../db/models/Giveaway.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

const JOIN_PREFIX = 'giveaway_join:';

function parseDurationToMs(input) {
  const match = input.match(/^(\d+)([mhd])$/i);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === 'm') return value * 60 * 1000;
  if (unit === 'h') return value * 60 * 60 * 1000;
  return value * 24 * 60 * 60 * 1000;
}

function pickWinners(participants, winnersCount) {
  const shuffled = [...participants].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(winnersCount, shuffled.length));
}

async function endGiveaway(client, giveaway) {
  if (giveaway.status !== 'active') return;
  giveaway.status = 'ended';
  await giveaway.save();

  const winners = pickWinners(giveaway.participants, giveaway.winnersCount);
  const winnerText = winners.length ? winners.map((id) => `<@${id}>`).join(', ') : 'Нет участников';
  const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);

  if (channel?.isTextBased()) {
    await channel.send({ embeds: [okEmbed('Розыгрыш завершён', `Приз: **${giveaway.prize}**\nПобедители: ${winnerText}`)] });
  }
}

export function startGiveawayWatcher(client) {
  const tick = async () => {
    const due = await Giveaway.find({ status: 'active', endsAt: { $lte: new Date() } }).limit(25);
    for (const giveaway of due) {
      await endGiveaway(client, giveaway);
    }
  };

  client.once('ready', () => {
    setInterval(tick, 60 * 1000);
  });
}

export const giveawayCommand = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Система розыгрышей (как Giveaway Bot)')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Создать розыгрыш')
        .addStringOption((opt) => opt.setName('prize').setDescription('Приз').setRequired(true))
        .addStringOption((opt) => opt.setName('duration').setDescription('Длительность: 30m, 2h, 1d').setRequired(true))
        .addIntegerOption((opt) => opt.setName('winners').setDescription('Кол-во победителей').setRequired(true).setMinValue(1).setMaxValue(20))
    )
    .addSubcommand((sub) =>
      sub
        .setName('end')
        .setDescription('Завершить розыгрыш досрочно')
        .addStringOption((opt) => opt.setName('id').setDescription('ID розыгрыша').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('reroll')
        .setDescription('Переизбрать победителей')
        .addStringOption((opt) => opt.setName('id').setDescription('ID розыгрыша').setRequired(true))
    ),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'create') {
      const prize = interaction.options.getString('prize', true);
      const duration = interaction.options.getString('duration', true);
      const winners = interaction.options.getInteger('winners', true);
      const durationMs = parseDurationToMs(duration);

      if (!durationMs) {
        return interaction.reply({ embeds: [errEmbed('Розыгрыш', 'Неверный формат времени. Пример: `30m`, `2h`, `1d`.')], ephemeral: true });
      }

      const giveaway = await Giveaway.create({
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        prize,
        winnersCount: winners,
        createdBy: interaction.user.id,
        endsAt: new Date(Date.now() + durationMs)
      });

      const joinButton = new ButtonBuilder()
        .setCustomId(`${JOIN_PREFIX}${giveaway.id}`)
        .setLabel('Участвовать')
        .setStyle(ButtonStyle.Success);
      const row = new ActionRowBuilder().addComponents(joinButton);
      const desc = `ID: ${giveaway.id}\nПриз: **${prize}**\nПобедителей: **${winners}**\nОкончание: <t:${Math.floor(giveaway.endsAt.getTime() / 1000)}:R>`;
      const msg = await interaction.reply({
        embeds: [infoEmbed('🎁 Новый розыгрыш', desc)],
        components: [row],
        fetchReply: true
      });

      giveaway.messageId = msg.id;
      await giveaway.save();
      return;
    }

    const id = interaction.options.getString('id', true);
    const giveaway = await Giveaway.findById(id);
    if (!giveaway) {
      return interaction.reply({ embeds: [errEmbed('Розыгрыш', 'Розыгрыш не найден.')], ephemeral: true });
    }

    if (sub === 'end') {
      await endGiveaway(interaction.client, giveaway);
      return interaction.reply({ embeds: [okEmbed('Розыгрыш', 'Розыгрыш завершён досрочно.')], ephemeral: true });
    }

    if (sub === 'reroll') {
      const winners = pickWinners(giveaway.participants, giveaway.winnersCount);
      const winnerText = winners.length ? winners.map((x) => `<@${x}>`).join(', ') : 'Нет участников';
      return interaction.reply({ embeds: [okEmbed('Переизбрание', `Новые победители: ${winnerText}`)] });
    }
  }
};

export async function handleGiveawayButton(interaction) {
  if (!interaction.customId.startsWith(JOIN_PREFIX)) return false;
  const giveawayId = interaction.customId.slice(JOIN_PREFIX.length);
  const giveaway = await Giveaway.findById(giveawayId);

  if (!giveaway || giveaway.status !== 'active') {
    await interaction.reply({ embeds: [errEmbed('Розыгрыш', 'Этот розыгрыш уже недоступен.')], ephemeral: true });
    return true;
  }

  if (!giveaway.participants.includes(interaction.user.id)) {
    giveaway.participants.push(interaction.user.id);
    await giveaway.save();
  }

  await interaction.reply({ embeds: [okEmbed('Участие подтверждено', 'Вы успешно участвуете в розыгрыше!')], ephemeral: true });
  return true;
}
