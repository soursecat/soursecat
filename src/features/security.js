import { errEmbed } from '../utils/embed.js';
import { SecurityLog } from '../db/models/SecurityLog.js';

const messageWindows = new Map();
const bannedWords = ['оскорбление1', 'оскорбление2', 'badword'];

function isLinkSpam(content) {
  const links = content.match(/https?:\/\//gi);
  return (links?.length || 0) >= 3;
}

function isMassMention(content) {
  const mentions = content.match(/<@!?\d+>|@everyone|@here/gi);
  return (mentions?.length || 0) >= 4;
}

function isBadWord(content) {
  const lower = content.toLowerCase();
  return bannedWords.some((word) => lower.includes(word));
}

function checkRateLimit(guildId, userId, now = Date.now()) {
  const key = `${guildId}:${userId}`;
  if (!messageWindows.has(key)) messageWindows.set(key, []);

  const windowMs = 10_000;
  const limit = 8;
  const arr = messageWindows.get(key).filter((ts) => now - ts <= windowMs);
  arr.push(now);
  messageWindows.set(key, arr);

  return arr.length > limit;
}

async function moderateMessage(message, type, reason) {
  await SecurityLog.create({
    guildId: message.guild.id,
    userId: message.author.id,
    type,
    details: reason
  });

  try {
    await message.delete();
  } catch {
    return;
  }

  await message.channel.send({
    embeds: [errEmbed('🛡️ AutoMod', `${message.author}, сообщение удалено: ${reason}`)]
  });
}

export function registerSecurityEvents(client) {
  client.on('messageCreate', async (message) => {
    if (!message.guild || message.author.bot) return;

    const content = message.content || '';

    if (checkRateLimit(message.guild.id, message.author.id)) {
      await moderateMessage(message, 'ddos_rate_limit', 'Слишком высокая частота сообщений (anti-DDoS).');
      return;
    }

    if (isBadWord(content)) {
      await moderateMessage(message, 'automod_badword', 'Обнаружено запрещённое слово.');
      return;
    }

    if (isLinkSpam(content)) {
      await moderateMessage(message, 'automod_link_spam', 'Обнаружен спам ссылками.');
      return;
    }

    if (isMassMention(content)) {
      await moderateMessage(message, 'automod_mass_mention', 'Обнаружен mass mention spam.');
    }
  });
}
