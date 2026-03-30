import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

const guildMusicState = new Map();

function getState(guildId) {
  if (!guildMusicState.has(guildId)) {
    guildMusicState.set(guildId, { queue: [], current: null, paused: false });
  }
  return guildMusicState.get(guildId);
}

export async function handleMusic(interaction) {
  const guildId = interaction.guildId;
  const sub = interaction.options.getSubcommand();
  const state = getState(guildId);

  if (sub === 'play') {
    const query = interaction.options.getString('query', true);
    state.queue.push({ query, requestedBy: interaction.user.id, addedAt: Date.now() });

    if (!state.current) {
      state.current = state.queue.shift();
    }

    return interaction.reply({
      embeds: [
        okEmbed('🎵 Музыка', `Трек добавлен в очередь: **${query}**\nСейчас играет: **${state.current.query}**`)
      ],
      ephemeral: true
    });
  }

  if (sub === 'skip') {
    if (!state.current) {
      return interaction.reply({ embeds: [errEmbed('Музыка', 'Сейчас ничего не играет.')], ephemeral: true });
    }

    state.current = state.queue.shift() || null;
    return interaction.reply({
      embeds: [okEmbed('⏭️ Пропуск', state.current ? `Следующий трек: **${state.current.query}**` : 'Очередь завершена.')],
      ephemeral: true
    });
  }

  if (sub === 'stop') {
    state.current = null;
    state.queue = [];
    return interaction.reply({ embeds: [okEmbed('⏹️ Музыка', 'Воспроизведение остановлено, очередь очищена.')], ephemeral: true });
  }

  if (sub === 'queue') {
    const lines = [];
    if (state.current) lines.push(`**Сейчас:** ${state.current.query}`);
    if (state.queue.length) {
      lines.push(...state.queue.slice(0, 10).map((t, i) => `${i + 1}. ${t.query}`));
    }

    return interaction.reply({
      embeds: [infoEmbed('📃 Очередь музыки', lines.length ? lines.join('\n') : 'Очередь пуста.')],
      ephemeral: true
    });
  }
}
