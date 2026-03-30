import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { GuildBackup } from '../db/models/GuildBackup.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

function serializeOverwrites(overwrites) {
  return overwrites.map((ow) => ({
    id: ow.id,
    type: ow.type,
    allow: ow.allow.bitfield?.toString() || '0',
    deny: ow.deny.bitfield?.toString() || '0'
  }));
}

export function buildGuildSnapshot(guild) {
  const roles = guild.roles.cache
    .filter((role) => role.name !== '@everyone')
    .sort((a, b) => b.position - a.position)
    .map((role) => ({
      name: role.name,
      color: role.color,
      hoist: role.hoist,
      mentionable: role.mentionable,
      permissions: role.permissions.bitfield.toString(),
      position: role.position
    }));

  const categories = guild.channels.cache
    .filter((c) => c.type === ChannelType.GuildCategory)
    .map((cat) => ({
      name: cat.name,
      position: cat.position,
      overwrites: serializeOverwrites(cat.permissionOverwrites.cache)
    }));

  const channels = guild.channels.cache
    .filter((c) => c.type !== ChannelType.GuildCategory)
    .map((ch) => ({
      name: ch.name,
      type: ch.type,
      topic: ch.topic || null,
      nsfw: !!ch.nsfw,
      bitrate: ch.bitrate || null,
      userLimit: ch.userLimit || null,
      rateLimitPerUser: ch.rateLimitPerUser || 0,
      parentName: ch.parent?.name || null,
      position: ch.position,
      overwrites: serializeOverwrites(ch.permissionOverwrites.cache)
    }));

  return {
    guildName: guild.name,
    createdAt: new Date().toISOString(),
    roles,
    categories,
    channels
  };
}

export async function createBackup(interaction) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ embeds: [errEmbed('Бэкапы', 'Требуется право Administrator.')], ephemeral: true });
  }

  const name = interaction.options.getString('name', true);
  const snapshot = buildGuildSnapshot(interaction.guild);

  const doc = await GuildBackup.create({
    guildId: interaction.guildId,
    createdBy: interaction.user.id,
    name,
    snapshot
  });

  return interaction.reply({
    embeds: [okEmbed('💾 Бэкап создан', `ID: **${doc.id}**\nИмя: **${doc.name}**\nРолей: ${snapshot.roles.length}\nКаналов: ${snapshot.channels.length}`)],
    ephemeral: true
  });
}

export async function listBackups(interaction) {
  const docs = await GuildBackup.find({ guildId: interaction.guildId }).sort({ createdAt: -1 }).limit(20);
  if (!docs.length) {
    return interaction.reply({ embeds: [infoEmbed('Бэкапы', 'Сохранённых бэкапов нет.')], ephemeral: true });
  }

  const lines = docs.map((b, idx) => `${idx + 1}. **${b.name}** | ID: ${b.id} | ${new Date(b.createdAt).toLocaleString('ru-RU')}`);
  return interaction.reply({ embeds: [infoEmbed('Список бэкапов', lines.join('\n'))], ephemeral: true });
}

export async function deleteBackup(interaction) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ embeds: [errEmbed('Бэкапы', 'Требуется право Administrator.')], ephemeral: true });
  }

  const id = interaction.options.getString('id', true);
  const doc = await GuildBackup.findOneAndDelete({ _id: id, guildId: interaction.guildId });

  if (!doc) {
    return interaction.reply({ embeds: [errEmbed('Бэкапы', 'Бэкап не найден.')], ephemeral: true });
  }

  return interaction.reply({ embeds: [okEmbed('🗑️ Бэкап удалён', `Удалён бэкап: **${doc.name}**`)], ephemeral: true });
}

export async function loadBackup(interaction) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ embeds: [errEmbed('Бэкапы', 'Требуется право Administrator.')], ephemeral: true });
  }

  const id = interaction.options.getString('id', true);
  const doc = await GuildBackup.findOne({ _id: id, guildId: interaction.guildId });

  if (!doc) {
    return interaction.reply({ embeds: [errEmbed('Бэкапы', 'Бэкап не найден.')], ephemeral: true });
  }

  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;
  for (const roleData of doc.snapshot.roles) {
    const existing = guild.roles.cache.find((r) => r.name === roleData.name);
    if (existing) {
      continue;
    }

    const created = await guild.roles.create({
      name: roleData.name,
      color: roleData.color,
      hoist: roleData.hoist,
      mentionable: roleData.mentionable,
      permissions: BigInt(roleData.permissions)
    });
  }

  const categoryMap = new Map();
  for (const catData of doc.snapshot.categories) {
    let cat = guild.channels.cache.find((c) => c.type === ChannelType.GuildCategory && c.name === catData.name);
    if (!cat) {
      cat = await guild.channels.create({ name: catData.name, type: ChannelType.GuildCategory });
    }
    categoryMap.set(catData.name, cat.id);
  }

  for (const chData of doc.snapshot.channels) {
    const exists = guild.channels.cache.find((c) => c.name === chData.name && c.type === chData.type);
    if (exists) continue;

    await guild.channels.create({
      name: chData.name,
      type: chData.type,
      topic: chData.topic || undefined,
      nsfw: chData.nsfw,
      bitrate: chData.bitrate || undefined,
      userLimit: chData.userLimit || undefined,
      rateLimitPerUser: chData.rateLimitPerUser || 0,
      parent: chData.parentName ? categoryMap.get(chData.parentName) : undefined
    });
  }

  return interaction.editReply({
    embeds: [okEmbed('♻️ Бэкап восстановлен', `Восстановление по бэкапу **${doc.name}** завершено.`)]
  });
}
