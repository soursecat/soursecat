import dotenv from 'dotenv';

dotenv.config();

const required = ['BOT_TOKEN', 'BOT_ID', 'MONGODB_URI'];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Отсутствует обязательная переменная окружения: ${key}`);
  }
}

export const env = {
  token: process.env.BOT_TOKEN,
  botId: process.env.BOT_ID,
  mongoUri: process.env.MONGODB_URI,
  ownerId: process.env.OWNER_DISCORD_ID,
  statusEmoji: process.env.BOT_STATUS_EMOJI || '🛰️',
  statusText: process.env.BOT_STATUS_TEXT || 'Управление через slash + select + modal',
  supportGuildId: process.env.SUPPORT_GUILD_ID,
  supportPremiumRoleId: process.env.ROLE_PREMIUM_USER_ID,
  supportPartnerRoleId: process.env.ROLE_DONATE_PARTNER_ID,
  supportAnnouncementsChannelId: process.env.CHANNEL_TECH_POSTS_ID
};
