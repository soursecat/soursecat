import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  SlashCommandBuilder
} from 'discord.js';
import { GuildConfig } from '../db/models/GuildConfig.js';
import { TariffBinding } from '../db/models/TariffBinding.js';
import { TariffRoleState } from '../db/models/TariffRoleState.js';
import { env } from '../config/env.js';
import { formatNotification, notificationMessages } from '../config/notificationMessages.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

const CHECK_INTERVAL_MS = 10 * 60 * 1000;
const CANCEL_PREFIX = 'tariff_cancel_confirm:';

const tierMeta = {
  premium: { label: 'Premium', bonus: 15 },
  partner: { label: 'Partner', bonus: 50 }
};

function getTierByRole(member) {
  if (env.supportPartnerRoleId && member.roles.cache.has(env.supportPartnerRoleId)) return 'partner';
  if (env.supportPremiumRoleId && member.roles.cache.has(env.supportPremiumRoleId)) return 'premium';
  return 'free';
}

async function updateGuildTier(guildId, tier) {
  const bonus = tierMeta[tier]?.bonus ?? 0;
  await GuildConfig.updateOne(
    { guildId },
    { $set: { subscriptionTier: tier === 'free' ? 'free' : tier, economyBonusPercent: bonus } },
    { upsert: true }
  );
}

async function notifyStateChange(client, member, oldTier, newTier) {
  if (!env.supportAnnouncementsChannelId) return;
  if (oldTier === newTier) return;

  const channel = await client.channels.fetch(env.supportAnnouncementsChannelId).catch(() => null);
  if (!channel?.isTextBased()) return;

  if (oldTier === 'free' && newTier !== 'free') {
    const text = formatNotification(notificationMessages.tariffActivated, {
      userTag: member.user.tag,
      guildName: member.guild.name,
      tierLabel: tierMeta[newTier].label
    });
    await channel.send({ embeds: [okEmbed('Тариф активирован', text)] });
  }

  if (oldTier !== 'free' && newTier === 'free') {
    const text = formatNotification(notificationMessages.tariffExpired, {
      userTag: member.user.tag,
      guildName: member.guild.name,
      tierLabel: tierMeta[oldTier].label
    });
    await channel.send({ embeds: [infoEmbed('Тариф завершён', text)] });
  }
}

export function registerTariffWatcher(client) {
  const tick = async () => {
    if (!env.supportGuildId) return;
    const guild = client.guilds.cache.get(env.supportGuildId);
    if (!guild) return;

    await guild.members.fetch();
    for (const member of guild.members.cache.values()) {
      const currentTier = getTierByRole(member);
      const state =
        (await TariffRoleState.findOne({ userId: member.id, guildId: guild.id })) ||
        (await TariffRoleState.create({ userId: member.id, guildId: guild.id, tier: 'free', lastNotifiedTier: 'free' }));

      if (state.lastNotifiedTier !== currentTier) {
        await notifyStateChange(client, member, state.lastNotifiedTier, currentTier);
      }

      state.tier = currentTier;
      state.lastNotifiedTier = currentTier;
      await state.save();
    }
  };

  client.once('ready', async () => {
    await tick();
    setInterval(tick, CHECK_INTERVAL_MS);
  });
}

async function requireAdmin(interaction) {
  if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({ embeds: [errEmbed('Тарифы', 'Нужны права администратора.')], ephemeral: true });
    return false;
  }
  return true;
}

export const tariffCommand = {
  data: new SlashCommandBuilder()
    .setName('tariff')
    .setDescription('Управление платными тарифами')
    .addSubcommand((sub) =>
      sub
        .setName('activate')
        .setDescription('Активировать тариф для сервера')
        .addStringOption((opt) =>
          opt
            .setName('tier')
            .setDescription('Выберите тариф')
            .setRequired(true)
            .addChoices({ name: 'Premium', value: 'premium' }, { name: 'Partner', value: 'partner' })
        )
        .addStringOption((opt) => opt.setName('owner_id').setDescription('ID владельца тарифа').setRequired(true))
    )
    .addSubcommand((sub) => sub.setName('cancel').setDescription('Отменить текущий тариф (с подтверждением)'))
    .addSubcommand((sub) =>
      sub
        .setName('transfer')
        .setDescription('Перенести тариф на другой сервер')
        .addStringOption((opt) => opt.setName('target_guild_id').setDescription('ID целевого сервера').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('upgrade')
        .setDescription('Повысить тариф до Partner')
        .addStringOption((opt) => opt.setName('owner_id').setDescription('ID владельца тарифа').setRequired(true))
    ),
  async execute(interaction) {
    if (!(await requireAdmin(interaction))) return;
    const sub = interaction.options.getSubcommand();

    if (sub === 'activate') {
      const tier = interaction.options.getString('tier', true);
      const ownerId = interaction.options.getString('owner_id', true);
      await TariffBinding.findOneAndUpdate(
        { guildId: interaction.guildId },
        { $set: { tier, ownerId, status: 'active', endedAt: null, activatedAt: new Date() } },
        { upsert: true, new: true }
      );
      await updateGuildTier(interaction.guildId, tier);

      return interaction.reply({
        embeds: [okEmbed('Тариф активирован', `Для сервера активирован тариф **${tierMeta[tier].label}**.`)],
        ephemeral: true
      });
    }

    if (sub === 'cancel') {
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`${CANCEL_PREFIX}${interaction.guildId}`).setLabel('Подтвердить отмену').setStyle(ButtonStyle.Danger)
      );
      return interaction.reply({
        embeds: [infoEmbed('Подтверждение', 'Нажмите кнопку ниже, чтобы отменить тариф.')],
        components: [row],
        ephemeral: true
      });
    }

    if (sub === 'transfer') {
      const targetGuildId = interaction.options.getString('target_guild_id', true);
      const binding = await TariffBinding.findOne({ guildId: interaction.guildId, status: 'active' });
      if (!binding) {
        return interaction.reply({ embeds: [errEmbed('Тарифы', 'На текущем сервере нет активного тарифа.')], ephemeral: true });
      }

      await TariffBinding.findOneAndUpdate(
        { guildId: targetGuildId },
        { $set: { ownerId: binding.ownerId, tier: binding.tier, status: 'active', sourceRoleId: binding.sourceRoleId } },
        { upsert: true }
      );
      binding.status = 'canceled';
      binding.endedAt = new Date();
      await binding.save();

      await updateGuildTier(interaction.guildId, 'free');
      await updateGuildTier(targetGuildId, binding.tier);

      return interaction.reply({
        embeds: [okEmbed('Тариф перенесён', `Тариф перенесён на сервер ID: **${targetGuildId}**.`)],
        ephemeral: true
      });
    }

    if (sub === 'upgrade') {
      const ownerId = interaction.options.getString('owner_id', true);
      const current = await TariffBinding.findOne({ guildId: interaction.guildId, status: 'active' });
      const oldTier = current?.tier || 'premium';
      await TariffBinding.findOneAndUpdate(
        { guildId: interaction.guildId },
        { $set: { ownerId, tier: 'partner', status: 'active', endedAt: null } },
        { upsert: true }
      );
      await updateGuildTier(interaction.guildId, 'partner');

      return interaction.reply({
        embeds: [okEmbed('Тариф повышен', `Текущий уровень: **${tierMeta[oldTier].label}** → **Partner**.`)],
        ephemeral: true
      });
    }
  }
};

export async function handleTariffCancelButton(interaction) {
  if (!interaction.customId.startsWith(CANCEL_PREFIX)) return false;
  const guildId = interaction.customId.slice(CANCEL_PREFIX.length);
  if (guildId !== interaction.guildId) {
    await interaction.reply({ embeds: [errEmbed('Тарифы', 'Неверный сервер для отмены.')], ephemeral: true });
    return true;
  }

  const binding = await TariffBinding.findOne({ guildId, status: 'active' });
  if (!binding) {
    await interaction.reply({ embeds: [errEmbed('Тарифы', 'Активный тариф не найден.')], ephemeral: true });
    return true;
  }

  binding.status = 'canceled';
  binding.endedAt = new Date();
  await binding.save();
  await updateGuildTier(guildId, 'free');

  await interaction.update({ embeds: [okEmbed('Тариф отменён', 'Тариф успешно отменён.')], components: [] });
  return true;
}
