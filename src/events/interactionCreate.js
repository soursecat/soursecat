import { errEmbed } from '../utils/embed.js';
import { handlePanelModal, handlePanelSelect } from '../commands/panel.js';
import { handleRegisterModal } from '../commands/register.js';
import { handleAuthorizationModal } from '../commands/authorization.js';
import { handleTicketModal, handleTicketSelect, isTicketModalId, isTicketSelectId } from '../features/tickets.js';
import { handleTariffCancelButton } from '../features/tariffs.js';
import { handleGiveawayButton } from '../features/giveaways.js';

export function registerInteractionCreate(client) {
  client.on('interactionCreate', async (interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        const cmd = client.commands.get(interaction.commandName);
        if (!cmd) return;
        await cmd.execute(interaction);
        return;
      }

      if (interaction.isStringSelectMenu()) {
        if (interaction.customId === 'dev_panel_menu') {
          await handlePanelSelect(interaction);
          return;
        }

        if (isTicketSelectId(interaction.customId)) {
          await handleTicketSelect(interaction);
          return;
        }
      }


      if (interaction.isButton()) {
        if (await handleTariffCancelButton(interaction)) {
          return;
        }

        if (await handleGiveawayButton(interaction)) {
          return;
        }
      }

      if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith('modal_project_') || interaction.customId === 'modal_server_add' || interaction.customId === 'modal_server_remove') {
          await handlePanelModal(interaction);
          return;
        }

        if (interaction.customId === 'modal_register_gta') {
          await handleRegisterModal(interaction);
          return;
        }

        if (interaction.customId === 'modal_register_cs') {
          await handleAuthorizationModal(interaction);
          return;
        }

        if (isTicketModalId(interaction.customId)) {
          await handleTicketModal(interaction);
        }
      }
    } catch (error) {
      if (interaction.isRepliable()) {
        const payload = { embeds: [errEmbed('Системная ошибка', error.message || 'Неизвестная ошибка')], ephemeral: true };
        if (interaction.deferred || interaction.replied) {
          await interaction.followUp(payload);
        } else {
          await interaction.reply(payload);
        }
      }
    }
  });
}
