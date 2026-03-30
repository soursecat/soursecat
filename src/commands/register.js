import {
  ActionRowBuilder,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionFlagsBits
} from 'discord.js';
import { GameBinding } from '../db/models/GameBinding.js';
import { errEmbed, okEmbed } from '../utils/embed.js';

export const registerCommand = {
  data: new SlashCommandBuilder()
    .setName('register')
    .setDescription('Привязка игрового аккаунта GTA')
    .addSubcommand((sub) => sub.setName('start').setDescription('Открыть форму привязки GTA аккаунта'))
    .addSubcommand((sub) =>
      sub
        .setName('verify')
        .setDescription('Подтвердить привязку пользователя (инициатор приглашения)')
        .addStringOption((opt) => opt.setName('project').setDescription('Название проекта').setRequired(true))
        .addUserOption((opt) => opt.setName('user').setDescription('Пользователь').setRequired(true))
    ),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'start') {
      const modal = new ModalBuilder().setCustomId('modal_register_gta').setTitle('Регистрация GTA-аккаунта');
      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('project').setLabel('Название проекта').setStyle(TextInputStyle.Short).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('nickname').setLabel('Никнейм').setStyle(TextInputStyle.Short).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('account_id').setLabel('Номер игрового аккаунта').setStyle(TextInputStyle.Short).setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId('phone').setLabel('Игровой телефон').setStyle(TextInputStyle.Short).setRequired(true)
        )
      );

      return interaction.showModal(modal);
    }

    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
      return interaction.reply({ embeds: [errEmbed('Регистрация', 'Для подтверждения нужны права Manage Server.')], ephemeral: true });
    }

    const projectName = interaction.options.getString('project', true);
    const user = interaction.options.getUser('user', true);

    const binding = await GameBinding.findOneAndUpdate(
      { guildId: interaction.guildId, userId: user.id, game: 'gta', projectName },
      { $set: { verified: true } },
      { new: true }
    );

    if (!binding) {
      return interaction.reply({ embeds: [errEmbed('Регистрация', 'У пользователя нет заявки на привязку для этого проекта.')], ephemeral: true });
    }

    return interaction.reply({
      embeds: [okEmbed('Регистрация', `Привязка подтверждена. Пользователь <@${user.id}> может получать инвайты в семьи/организации.`)]
    });
  }
};

export async function handleRegisterModal(interaction) {
  const projectName = interaction.fields.getTextInputValue('project').trim();
  const nickname = interaction.fields.getTextInputValue('nickname').trim();
  const accountId = interaction.fields.getTextInputValue('account_id').trim();
  const phone = interaction.fields.getTextInputValue('phone').trim();

  try {
    await GameBinding.findOneAndUpdate(
      {
        guildId: interaction.guildId,
        userId: interaction.user.id,
        game: 'gta',
        projectName
      },
      {
        nickname,
        accountId,
        phone,
        verified: false
      },
      { upsert: true, new: true }
    );

    return interaction.reply({
      embeds: [okEmbed('Заявка создана', 'Данные сохранены. Ожидайте подтверждение со стороны инициатора приглашения/администрации проекта.')],
      ephemeral: true
    });
  } catch (error) {
    return interaction.reply({ embeds: [errEmbed('Ошибка', `Не удалось сохранить привязку: ${error.message}`)], ephemeral: true });
  }
}
