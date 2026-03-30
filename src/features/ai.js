import { errEmbed, okEmbed } from '../utils/embed.js';

export async function answerAI(question) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return { ok: false, text: 'OPENAI_API_KEY не указан в .env' };
  }

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      input: `Ответь на русском языке кратко и полезно: ${question}`
    })
  });

  if (!response.ok) {
    const err = await response.text();
    return { ok: false, text: `Ошибка AI API: ${err.slice(0, 300)}` };
  }

  const data = await response.json();
  const text = data.output_text || 'AI не вернул текст.';
  return { ok: true, text };
}

export async function handleAI(interaction) {
  const question = interaction.options.getString('prompt', true);
  await interaction.deferReply({ ephemeral: true });

  try {
    const result = await answerAI(question);
    if (!result.ok) {
      return interaction.editReply({ embeds: [errEmbed('AI', result.text)] });
    }

    return interaction.editReply({ embeds: [okEmbed('🤖 AI-ответ', result.text.slice(0, 3900))] });
  } catch (error) {
    return interaction.editReply({ embeds: [errEmbed('AI', `Сбой при генерации: ${error.message}`)] });
  }
}
