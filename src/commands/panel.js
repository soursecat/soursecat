import {
  ActionRowBuilder,
  ModalBuilder,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';
import { infoEmbed, okEmbed, errEmbed } from '../utils/embed.js';
import { GameProject } from '../db/models/GameProject.js';

const DEV_PANEL_MENU_ID = 'dev_panel_menu';
const ALLOWED_GAMES = ['gta5', 'gtamta', 'gtacrmp', 'gtasamp', 'cs2', 'csgo', 'css', 'cs16', 'minecraft'];

export const panelCommand = {
  data: new SlashCommandBuilder().setName('panel').setDescription('Панель управления разработчика'),
  async execute(interaction) {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(DEV_PANEL_MENU_ID)
      .setPlaceholder('Выберите действие')
      .addOptions(
        {
          label: 'Добавить проект',
          value: 'project_add',
          description: 'Создать игровой проект'
        },
        {
          label: 'Удалить проект',
          value: 'project_remove',
          description: 'Удалить игровой проект'
        },
        {
          label: 'Добавить сервер проекта',
          value: 'server_add',
          description: 'Добавить сервер в проект'
        },
        {
          label: 'Удалить сервер проекта',
          value: 'server_remove',
          description: 'Удалить сервер из проекта'
        }
      );

    return interaction.reply({
      embeds: [infoEmbed('Панель разработчика', 'Управление выполняется через select menu и modal.')],
      components: [new ActionRowBuilder().addComponents(menu)],
      ephemeral: true
    });
  }
};

export async function handlePanelSelect(interaction) {
  const [action] = interaction.values;

  if (action === 'project_add') {
    const modal = new ModalBuilder().setCustomId('modal_project_add').setTitle('Добавление проекта');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('project_name').setLabel('Название проекта').setStyle(TextInputStyle.Short).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('project_game')
          .setLabel('Игра (gta5/gtamta/gtacrmp/gtasamp/cs2/csgo/css/cs16/minecraft)')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
      )
    );

    return interaction.showModal(modal);
  }

  if (action === 'project_remove') {
    const modal = new ModalBuilder().setCustomId('modal_project_remove').setTitle('Удаление проекта');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('project_name').setLabel('Название проекта').setStyle(TextInputStyle.Short).setRequired(true)
      )
    );

    return interaction.showModal(modal);
  }

  if (action === 'server_add') {
    const modal = new ModalBuilder().setCustomId('modal_server_add').setTitle('Добавление сервера');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('project_name').setLabel('Название проекта').setStyle(TextInputStyle.Short).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('server_payload')
          .setLabel('Сервер: имя|слоты|жанр|ip')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('Downtown|120|RP|127.0.0.1:22005')
          .setRequired(true)
      )
    );

    return interaction.showModal(modal);
  }

  if (action === 'server_remove') {
    const modal = new ModalBuilder().setCustomId('modal_server_remove').setTitle('Удаление сервера проекта');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('project_name').setLabel('Название проекта').setStyle(TextInputStyle.Short).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('server_name').setLabel('Название сервера').setStyle(TextInputStyle.Short).setRequired(true)
      )
    );

    return interaction.showModal(modal);
  }
}

export async function handlePanelModal(interaction) {
  if (interaction.customId === 'modal_project_add') {
    const projectName = interaction.fields.getTextInputValue('project_name').trim();
    const game = interaction.fields.getTextInputValue('project_game').trim().toLowerCase();

    if (!ALLOWED_GAMES.includes(game)) {
      return interaction.reply({
        embeds: [errEmbed('Ошибка', 'Указан неподдерживаемый мод игры.')],
        ephemeral: true
      });
    }

    try {
      const project = await GameProject.create({ guildId: interaction.guildId, projectName, game, servers: [] });
      return interaction.reply({
        embeds: [okEmbed('Проект создан', `Проект **${project.projectName}** (${project.game}) добавлен.`)],
        ephemeral: true
      });
    } catch (error) {
      return interaction.reply({ embeds: [errEmbed('Ошибка', `Не удалось создать проект: ${error.message}`)], ephemeral: true });
    }
  }

  if (interaction.customId === 'modal_project_remove') {
    const projectName = interaction.fields.getTextInputValue('project_name').trim();
    const project = await GameProject.findOneAndDelete({ guildId: interaction.guildId, projectName });

    if (!project) {
      return interaction.reply({ embeds: [errEmbed('Проект не найден', 'Указанный проект не найден.')], ephemeral: true });
    }

    return interaction.reply({ embeds: [okEmbed('Проект удалён', `Проект **${projectName}** удалён.`)], ephemeral: true });
  }

  if (interaction.customId === 'modal_server_add') {
    const projectName = interaction.fields.getTextInputValue('project_name').trim();
    const [serverName, slotsRaw, genre, ip] = interaction.fields.getTextInputValue('server_payload').split('|').map((x) => x?.trim());

    const project = await GameProject.findOne({ guildId: interaction.guildId, projectName });
    if (!project) {
      return interaction.reply({ embeds: [errEmbed('Проект не найден', 'Сначала добавьте проект в панели разработчика.')], ephemeral: true });
    }

    project.servers.push({ serverName, slots: Number(slotsRaw), genre, ip });
    await project.save();

    return interaction.reply({
      embeds: [okEmbed('Сервер добавлен', `Сервер **${serverName}** привязан к проекту **${projectName}**.`)],
      ephemeral: true
    });
  }

  if (interaction.customId === 'modal_server_remove') {
    const projectName = interaction.fields.getTextInputValue('project_name').trim();
    const serverName = interaction.fields.getTextInputValue('server_name').trim();

    const project = await GameProject.findOne({ guildId: interaction.guildId, projectName });
    if (!project) {
      return interaction.reply({ embeds: [errEmbed('Проект не найден', 'Сначала добавьте проект в панели разработчика.')], ephemeral: true });
    }

    const before = project.servers.length;
    project.servers = project.servers.filter((x) => x.serverName !== serverName);
    await project.save();

    if (before === project.servers.length) {
      return interaction.reply({ embeds: [errEmbed('Сервер не найден', 'На проекте нет сервера с таким названием.')], ephemeral: true });
    }

    return interaction.reply({
      embeds: [okEmbed('Сервер удалён', `Сервер **${serverName}** удалён из проекта **${projectName}**.`)],
      ephemeral: true
    });
  }
}
