import {
  ActionRowBuilder,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';
import { GameBinding } from '../db/models/GameBinding.js';
import { errEmbed, okEmbed } from '../utils/embed.js';

export const authorizationCommand = {
  data: new SlashCommandBuilder().setName('authorization').setDescription('Привязка аккаунта Counter-Strike'),
  async execute(interaction) {
    const modal = new ModalBuilder().setCustomId('modal_register_cs').setTitle('Авторизация Counter-Strike');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('project').setLabel('Название проекта').setStyle(TextInputStyle.Short).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('steam').setLabel('Ссылка на Steam').setStyle(TextInputStyle.Short).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('plugin_code').setLabel('Код из плагина').setStyle(TextInputStyle.Short).setRequired(true)
      )
    );
    return interaction.showModal(modal);
  }
};

export async function handleAuthorizationModal(interaction) {
  const projectName = interaction.fields.getTextInputValue('project').trim();
  const steamUrl = interaction.fields.getTextInputValue('steam').trim();
  const pluginCode = interaction.fields.getTextInputValue('plugin_code').trim();

  try {
    await GameBinding.findOneAndUpdate(
      {
        guildId: interaction.guildId,
        userId: interaction.user.id,
        game: 'cs',
        projectName
      },
      {
        nickname: 'steam-user',
        accountId: pluginCode,
        steamUrl,
        verified: false
      },
      { upsert: true, new: true }
    );

    return interaction.reply({
      embeds: [okEmbed('Заявка отправлена', 'Привязка сохранена. Проверка будет выполнена через серверный плагин.')],
      ephemeral: true
    });
  } catch (error) {
    return interaction.reply({ embeds: [errEmbed('Ошибка', `Не удалось выполнить авторизацию: ${error.message}`)], ephemeral: true });
  }
}
