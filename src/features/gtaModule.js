import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { GameBinding } from '../db/models/GameBinding.js';
import { GameProject } from '../db/models/GameProject.js';
import { GtaOrganization } from '../db/models/GtaOrganization.js';
import { GtaFamily } from '../db/models/GtaFamily.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

const GTA_GAMES = ['gta5', 'gtamta', 'gtacrmp', 'gtasamp'];

function parseList(raw) {
  return raw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

async function ensureGtaProject(guildId, projectName) {
  const project = await GameProject.findOne({ guildId, projectName, game: { $in: GTA_GAMES } });
  return project;
}

async function ensureBound(guildId, userId, projectName) {
  return GameBinding.findOne({ guildId, userId, projectName, game: 'gta', verified: true });
}

function isManager(interaction) {
  return interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild);
}

function updateMemberRank(list, userId, ranks, direction) {
  const idx = list.findIndex((x) => x.userId === userId);
  if (idx === -1) return false;
  const member = list[idx];
  const currentRankIndex = Math.max(0, ranks.indexOf(member.rank));
  const next = direction === 'up' ? Math.min(ranks.length - 1, currentRankIndex + 1) : Math.max(0, currentRankIndex - 1);
  member.rank = ranks[next] || member.rank;
  list[idx] = member;
  return true;
}

export const gtaOrgCommand = {
  data: new SlashCommandBuilder()
    .setName('gta-org')
    .setDescription('Управление GTA-организациями')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Создать организацию')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Название').setRequired(true))
        .addStringOption((opt) => opt.setName('tag').setDescription('Тэг').setRequired(true))
        .addStringOption((opt) => opt.setName('description').setDescription('Описание').setRequired(true))
        .addStringOption((opt) =>
          opt
            .setName('group')
            .setDescription('Группа')
            .setRequired(true)
            .addChoices(
              { name: 'Государственная', value: 'government' },
              { name: 'Коммерческая', value: 'commercial' },
              { name: 'Криминальная', value: 'criminal' }
            )
        )
        .addStringOption((opt) => opt.setName('ranks').setDescription('Ранги через запятую').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('set-leader')
        .setDescription('Назначить лидера организации')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Организация').setRequired(true))
        .addUserOption((opt) => opt.setName('user').setDescription('Лидер').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('employee')
        .setDescription('Управление сотрудниками')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Организация').setRequired(true))
        .addStringOption((opt) =>
          opt
            .setName('action')
            .setDescription('Действие')
            .setRequired(true)
            .addChoices(
              { name: 'Принять', value: 'hire' },
              { name: 'Повысить', value: 'promote' },
              { name: 'Понизить', value: 'demote' },
              { name: 'Уволить', value: 'fire' },
              { name: 'Выговор', value: 'warn' },
              { name: 'Снять выговор', value: 'unwarn' },
              { name: 'ЧС', value: 'blacklist' },
              { name: 'Снять ЧС', value: 'unblacklist' }
            )
        )
        .addUserOption((opt) => opt.setName('user').setDescription('Участник').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('settings')
        .setDescription('Тип, отделы, транспорт и магазин')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Организация').setRequired(true))
        .addStringOption((opt) =>
          opt
            .setName('target')
            .setDescription('Что меняем')
            .setRequired(true)
            .addChoices(
              { name: 'Тип', value: 'type' },
              { name: 'Отделы', value: 'departments' },
              { name: 'Транспорт', value: 'transport' },
              { name: 'Магазин', value: 'store' }
            )
        )
        .addStringOption((opt) => opt.setName('mode').setDescription('open/closed/add/remove').setRequired(true))
        .addStringOption((opt) => opt.setName('value').setDescription('Значение').setRequired(false))
    )
    .addSubcommand((sub) =>
      sub
        .setName('fund')
        .setDescription('Управление общаком')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Организация').setRequired(true))
        .addStringOption((opt) => opt.setName('action').setDescription('deposit/withdraw').setRequired(true))
        .addIntegerOption((opt) => opt.setName('amount').setDescription('Сумма').setRequired(true).setMinValue(1))
    )
    .addSubcommand((sub) =>
      sub
        .setName('invite')
        .setDescription('Проверка привязки и выдача инвайта')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Организация').setRequired(true))
        .addUserOption((opt) => opt.setName('user').setDescription('Кого приглашаем').setRequired(true))
    ),
  async execute(interaction) {
    if (!isManager(interaction)) {
      return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Нужны права Manage Server.')], ephemeral: true });
    }

    const sub = interaction.options.getSubcommand();
    const projectName = interaction.options.getString('project', true);
    const project = await ensureGtaProject(interaction.guildId, projectName);
    if (!project) {
      return interaction.reply({ embeds: [errEmbed('GTA Организации', 'GTA проект не найден в панели разработчика.')], ephemeral: true });
    }

    if (sub === 'create') {
      const name = interaction.options.getString('name', true);
      const tag = interaction.options.getString('tag', true);
      const description = interaction.options.getString('description', true);
      const group = interaction.options.getString('group', true);
      const ranks = parseList(interaction.options.getString('ranks', true));

      const doc = await GtaOrganization.findOneAndUpdate(
        { guildId: interaction.guildId, projectName, name },
        { $setOnInsert: { tag, description, group, ranks, employees: [] } },
        { upsert: true, new: true }
      );

      return interaction.reply({ embeds: [okEmbed('GTA Организации', `Организация **${doc.name}** создана.`)], ephemeral: true });
    }

    const name = interaction.options.getString('name', true);
    const org = await GtaOrganization.findOne({ guildId: interaction.guildId, projectName, name });
    if (!org) {
      return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Организация не найдена.')], ephemeral: true });
    }

    if (sub === 'set-leader') {
      const user = interaction.options.getUser('user', true);
      org.leaderId = user.id;
      if (!org.employees.some((x) => x.userId === user.id)) {
        org.employees.push({ userId: user.id, rank: org.ranks.at(-1) || 'Лидер', reprimands: 0, blacklisted: false });
      }
      await org.save();
      return interaction.reply({ embeds: [okEmbed('GTA Организации', `Лидер организации: <@${user.id}>.`)] });
    }

    if (sub === 'employee') {
      const action = interaction.options.getString('action', true);
      const user = interaction.options.getUser('user', true);
      const idx = org.employees.findIndex((x) => x.userId === user.id);

      if (action === 'hire') {
        if (idx !== -1) {
          return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Игрок уже состоит в организации.')], ephemeral: true });
        }
        const binding = await ensureBound(interaction.guildId, user.id, projectName);
        if (!binding) {
          return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Нельзя принять: у игрока нет подтверждённой GTA-привязки.')], ephemeral: true });
        }
        org.employees.push({ userId: user.id, rank: org.ranks[0] || 'Новичок', reprimands: 0, blacklisted: false });
      }

      if (idx === -1 && action !== 'hire') {
        return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Сотрудник не найден.')], ephemeral: true });
      }

      if (action === 'promote') updateMemberRank(org.employees, user.id, org.ranks, 'up');
      if (action === 'demote') updateMemberRank(org.employees, user.id, org.ranks, 'down');
      if (action === 'fire') org.employees = org.employees.filter((x) => x.userId !== user.id);
      if (action === 'warn') org.employees[idx].reprimands += 1;
      if (action === 'unwarn') org.employees[idx].reprimands = Math.max(0, org.employees[idx].reprimands - 1);
      if (action === 'blacklist') org.employees[idx].blacklisted = true;
      if (action === 'unblacklist') org.employees[idx].blacklisted = false;

      await org.save();
      return interaction.reply({ embeds: [okEmbed('GTA Организации', `Действие **${action}** выполнено для <@${user.id}>.`)] });
    }

    if (sub === 'settings') {
      const target = interaction.options.getString('target', true);
      const mode = interaction.options.getString('mode', true).toLowerCase();
      const value = interaction.options.getString('value');

      if (target === 'type') {
        if (!['open', 'closed'].includes(mode)) {
          return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Для типа используйте только open/closed.')], ephemeral: true });
        }
        org.type = mode;
      }

      if (target === 'departments') {
        if (!value) return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Нужно указать значение отдела.')], ephemeral: true });
        if (mode === 'add' && !org.departments.includes(value)) org.departments.push(value);
        if (mode === 'remove') org.departments = org.departments.filter((x) => x !== value);
      }

      if (target === 'transport') {
        if (!value) return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Нужно указать транспорт.')], ephemeral: true });
        if (mode === 'add' && !org.transport.includes(value)) org.transport.push(value);
        if (mode === 'remove') org.transport = org.transport.filter((x) => x !== value);
      }

      if (target === 'store') {
        if (!value) return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Нужно указать позицию магазина.')], ephemeral: true });
        if (mode === 'add' && !org.storeItems.includes(value)) org.storeItems.push(value);
        if (mode === 'remove') org.storeItems = org.storeItems.filter((x) => x !== value);
      }

      await org.save();
      return interaction.reply({ embeds: [okEmbed('GTA Организации', `Настройка **${target}** обновлена.`)] });
    }

    if (sub === 'fund') {
      const action = interaction.options.getString('action', true).toLowerCase();
      const amount = interaction.options.getInteger('amount', true);
      if (action === 'deposit') org.commonFund += amount;
      if (action === 'withdraw') org.commonFund = Math.max(0, org.commonFund - amount);
      await org.save();
      return interaction.reply({ embeds: [infoEmbed('GTA Организации', `Текущий общак: **${org.commonFund}**.`)] });
    }

    if (sub === 'invite') {
      const user = interaction.options.getUser('user', true);
      const binding = await ensureBound(interaction.guildId, user.id, projectName);
      if (!binding) {
        return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Инвайт невозможен: аккаунт не привязан/не подтверждён.')], ephemeral: true });
      }
      const invite = await interaction.channel.createInvite({ maxAge: 3600, maxUses: 1, unique: true }).catch(() => null);
      if (!invite) {
        return interaction.reply({ embeds: [errEmbed('GTA Организации', 'Не удалось создать ссылку-приглашение.')], ephemeral: true });
      }
      return interaction.reply({ embeds: [okEmbed('GTA Организации', `Проверка успешна. Инвайт для <@${user.id}>: ${invite.url}`)] });
    }
  }
};

export const gtaFamilyCommand = {
  data: new SlashCommandBuilder()
    .setName('gta-family')
    .setDescription('Создание и управление семьями GTA')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Создать семью')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Название семьи').setRequired(true))
        .addStringOption((opt) => opt.setName('description').setDescription('Описание').setRequired(true))
        .addStringOption((opt) => opt.setName('ranks').setDescription('Ранги через запятую').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('member')
        .setDescription('Управление участниками семьи')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Семья').setRequired(true))
        .addStringOption((opt) =>
          opt
            .setName('action')
            .setDescription('Действие')
            .setRequired(true)
            .addChoices(
              { name: 'Принять', value: 'hire' },
              { name: 'Повысить', value: 'promote' },
              { name: 'Понизить', value: 'demote' },
              { name: 'Уволить', value: 'fire' },
              { name: 'ЧС семьи', value: 'blacklist' },
              { name: 'Снять ЧС семьи', value: 'unblacklist' }
            )
        )
        .addUserOption((opt) => opt.setName('user').setDescription('Участник').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('settings')
        .setDescription('Тип, отделы, напоминания и ко-фамы')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Семья').setRequired(true))
        .addStringOption((opt) =>
          opt
            .setName('target')
            .setDescription('Что меняем')
            .setRequired(true)
            .addChoices(
              { name: 'Тип', value: 'type' },
              { name: 'Отделы', value: 'departments' },
              { name: 'Напоминание', value: 'event' },
              { name: 'Связь с семьёй', value: 'cofamily' }
            )
        )
        .addStringOption((opt) => opt.setName('mode').setDescription('open/closed/add/remove/set').setRequired(true))
        .addStringOption((opt) => opt.setName('value').setDescription('Значение').setRequired(false))
    )
    .addSubcommand((sub) =>
      sub
        .setName('fund')
        .setDescription('Управление общаком семьи')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Семья').setRequired(true))
        .addStringOption((opt) => opt.setName('action').setDescription('deposit/withdraw').setRequired(true))
        .addIntegerOption((opt) => opt.setName('amount').setDescription('Сумма').setRequired(true).setMinValue(1))
    )
    .addSubcommand((sub) =>
      sub
        .setName('assets')
        .setDescription('Транспорт, магазин, маркетплейс семьи')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Семья').setRequired(true))
        .addStringOption((opt) =>
          opt
            .setName('target')
            .setDescription('Секция')
            .setRequired(true)
            .addChoices(
              { name: 'Транспорт', value: 'transport' },
              { name: 'Магазин', value: 'store' },
              { name: 'Маркетплейс', value: 'market' }
            )
        )
        .addStringOption((opt) => opt.setName('mode').setDescription('add/remove').setRequired(true))
        .addStringOption((opt) => opt.setName('value').setDescription('Значение').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('invite')
        .setDescription('Проверка привязки и инвайт в семью')
        .addStringOption((opt) => opt.setName('project').setDescription('Проект').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Семья').setRequired(true))
        .addUserOption((opt) => opt.setName('user').setDescription('Кого приглашаем').setRequired(true))
    ),
  async execute(interaction) {
    if (!isManager(interaction)) {
      return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Нужны права Manage Server.')], ephemeral: true });
    }

    const sub = interaction.options.getSubcommand();
    const projectName = interaction.options.getString('project', true);
    const project = await ensureGtaProject(interaction.guildId, projectName);
    if (!project) {
      return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'GTA проект не найден в панели разработчика.')], ephemeral: true });
    }

    if (sub === 'create') {
      const name = interaction.options.getString('name', true);
      const description = interaction.options.getString('description', true);
      const ranks = parseList(interaction.options.getString('ranks', true));

      const family = await GtaFamily.findOneAndUpdate(
        { guildId: interaction.guildId, projectName, name },
        {
          $setOnInsert: {
            description,
            leaderId: interaction.user.id,
            members: [{ userId: interaction.user.id, rank: ranks.at(-1) || 'Глава', blacklisted: false }]
          }
        },
        { upsert: true, new: true }
      );

      return interaction.reply({ embeds: [okEmbed('GTA Семьи', `Семья **${family.name}** создана.`)] });
    }

    const name = interaction.options.getString('name', true);
    const family = await GtaFamily.findOne({ guildId: interaction.guildId, projectName, name });
    if (!family) {
      return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Семья не найдена.')], ephemeral: true });
    }

    if (sub === 'member') {
      const action = interaction.options.getString('action', true);
      const user = interaction.options.getUser('user', true);
      const idx = family.members.findIndex((x) => x.userId === user.id);

      if (action === 'hire') {
        if (idx !== -1) return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Игрок уже состоит в семье.')], ephemeral: true });
        const binding = await ensureBound(interaction.guildId, user.id, projectName);
        if (!binding) return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Нет подтверждённой GTA-привязки.')], ephemeral: true });
        family.members.push({ userId: user.id, rank: 'Новичок', blacklisted: false });
      }

      if (idx === -1 && action !== 'hire') return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Участник не найден.')], ephemeral: true });

      if (action === 'promote') family.members[idx].rank = 'Старший';
      if (action === 'demote') family.members[idx].rank = 'Новичок';
      if (action === 'fire') family.members = family.members.filter((x) => x.userId !== user.id);
      if (action === 'blacklist') family.members[idx].blacklisted = true;
      if (action === 'unblacklist') family.members[idx].blacklisted = false;

      await family.save();
      return interaction.reply({ embeds: [okEmbed('GTA Семьи', `Действие **${action}** выполнено для <@${user.id}>.`)] });
    }

    if (sub === 'settings') {
      const target = interaction.options.getString('target', true);
      const mode = interaction.options.getString('mode', true).toLowerCase();
      const value = interaction.options.getString('value');

      if (target === 'type') {
        if (!['open', 'closed'].includes(mode)) {
          return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Для типа используйте open/closed.')], ephemeral: true });
        }
        family.type = mode;
      }

      if (target === 'departments') {
        if (!value) return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Нужно значение отдела.')], ephemeral: true });
        if (mode === 'add' && !family.departments.includes(value)) family.departments.push(value);
        if (mode === 'remove') family.departments = family.departments.filter((x) => x !== value);
      }

      if (target === 'event') {
        if (!value) return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Нужно текст напоминания.')], ephemeral: true });
        family.eventReminderText = value;
      }

      if (target === 'cofamily') {
        if (!value) return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Нужно название семьи для связи.')], ephemeral: true });
        if (mode === 'add' && !family.linkedFamilies.includes(value)) family.linkedFamilies.push(value);
        if (mode === 'remove') family.linkedFamilies = family.linkedFamilies.filter((x) => x !== value);
      }

      await family.save();
      return interaction.reply({ embeds: [okEmbed('GTA Семьи', `Настройка **${target}** обновлена.`)] });
    }

    if (sub === 'fund') {
      const action = interaction.options.getString('action', true).toLowerCase();
      const amount = interaction.options.getInteger('amount', true);
      if (action === 'deposit') family.commonFund += amount;
      if (action === 'withdraw') family.commonFund = Math.max(0, family.commonFund - amount);
      await family.save();
      return interaction.reply({ embeds: [infoEmbed('GTA Семьи', `Текущий общак семьи: **${family.commonFund}**.`)] });
    }

    if (sub === 'assets') {
      const target = interaction.options.getString('target', true);
      const mode = interaction.options.getString('mode', true);
      const value = interaction.options.getString('value', true);

      const map = {
        transport: 'transport',
        store: 'storeItems',
        market: 'marketplace'
      };

      const key = map[target];
      if (mode === 'add' && !family[key].includes(value)) family[key].push(value);
      if (mode === 'remove') family[key] = family[key].filter((x) => x !== value);

      await family.save();
      return interaction.reply({ embeds: [okEmbed('GTA Семьи', `Секция **${target}** обновлена.`)] });
    }

    if (sub === 'invite') {
      const user = interaction.options.getUser('user', true);
      const binding = await ensureBound(interaction.guildId, user.id, projectName);
      if (!binding) {
        return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Инвайт невозможен: аккаунт не привязан/не подтверждён.')], ephemeral: true });
      }
      const invite = await interaction.channel.createInvite({ maxAge: 3600, maxUses: 1, unique: true }).catch(() => null);
      if (!invite) {
        return interaction.reply({ embeds: [errEmbed('GTA Семьи', 'Не удалось создать ссылку-приглашение.')], ephemeral: true });
      }
      return interaction.reply({ embeds: [okEmbed('GTA Семьи', `Проверка успешна. Инвайт для <@${user.id}>: ${invite.url}`)] });
    }
  }
};
