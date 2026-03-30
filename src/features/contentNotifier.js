import { GuildConfig } from '../db/models/GuildConfig.js';
import { ContentSubscription } from '../db/models/ContentSubscription.js';
import { errEmbed, infoEmbed, okEmbed } from '../utils/embed.js';

const PREMIUM_ONLY_PLATFORMS = new Set(['tiktok', 'kick', 'reddit']);

function isPremiumOrHigher(tier) {
  return tier === 'premium' || tier === 'partner';
}

function parseRssLatestItem(xml) {
  const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/i) || xml.match(/<item>([\s\S]*?)<\/item>/i);
  if (!entry) return null;

  const block = entry[1];
  const id = (block.match(/<yt:videoId>(.*?)<\/yt:videoId>/i)?.[1]
    || block.match(/<id>(.*?)<\/id>/i)?.[1]
    || block.match(/<guid[^>]*>(.*?)<\/guid>/i)?.[1]
    || block.match(/<link>(.*?)<\/link>/i)?.[1]
    || '').trim();

  const title = (block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || 'Новый контент').replace(/<!\[CDATA\[|\]\]>/g, '').trim();
  const link = (block.match(/<link[^>]*href="([^"]+)"/i)?.[1]
    || block.match(/<link>(.*?)<\/link>/i)?.[1]
    || '').trim();

  const publishedAt = (block.match(/<published>(.*?)<\/published>/i)?.[1]
    || block.match(/<pubDate>(.*?)<\/pubDate>/i)?.[1]
    || new Date().toISOString()).trim();

  return id ? { id, title, link, publishedAt } : null;
}

async function fetchYoutubeLatest(sourceId) {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(sourceId)}`;
  const resp = await fetch(url);
  if (!resp.ok) return null;
  const xml = await resp.text();
  return parseRssLatestItem(xml);
}

async function fetchRedditLatest(sourceId) {
  const clean = sourceId.replace(/^r\//i, '');
  const url = `https://www.reddit.com/r/${encodeURIComponent(clean)}/new.json?limit=1`;
  const resp = await fetch(url, { headers: { 'User-Agent': 'SourseCatBot/0.1' } });
  if (!resp.ok) return null;
  const json = await resp.json();
  const post = json?.data?.children?.[0]?.data;
  if (!post?.id) return null;

  return {
    id: post.id,
    title: post.title || 'Новый пост Reddit',
    link: `https://reddit.com${post.permalink || ''}`,
    publishedAt: new Date((post.created_utc || 0) * 1000).toISOString()
  };
}

async function fetchRssByUrl(sourceId) {
  const resp = await fetch(sourceId);
  if (!resp.ok) return null;
  const xml = await resp.text();
  return parseRssLatestItem(xml);
}

async function fetchVkLatest(sourceId) {
  const token = process.env.VK_SERVICE_TOKEN;
  if (!token) return null;

  const url = new URL('https://api.vk.com/method/wall.get');
  url.searchParams.set('domain', sourceId);
  url.searchParams.set('count', '1');
  url.searchParams.set('v', '5.199');
  url.searchParams.set('access_token', token);

  const resp = await fetch(url);
  if (!resp.ok) return null;

  const json = await resp.json();
  const item = json?.response?.items?.[0];
  if (!item?.id) return null;

  return {
    id: `${item.owner_id}_${item.id}`,
    title: item.text?.slice(0, 160) || 'Новый пост VK',
    link: `https://vk.com/wall${item.owner_id}_${item.id}`,
    publishedAt: new Date((item.date || 0) * 1000).toISOString()
  };
}

async function fetchLatestContent(platform, sourceId) {
  if (platform === 'youtube') return fetchYoutubeLatest(sourceId);
  if (platform === 'reddit') return fetchRedditLatest(sourceId);
  if (platform === 'vk') return fetchVkLatest(sourceId);

  if (platform === 'twitch' || platform === 'trovo' || platform === 'tiktok' || platform === 'kick') {
    if (sourceId.startsWith('http://') || sourceId.startsWith('https://')) {
      return fetchRssByUrl(sourceId);
    }
    return null;
  }

  return null;
}

export async function addContentSubscription(interaction) {
  const platform = interaction.options.getString('platform', true);
  const sourceId = interaction.options.getString('source', true);
  const channel = interaction.options.getChannel('channel', true);
  const mentionRole = interaction.options.getRole('role');

  const cfg = await GuildConfig.findOne({ guildId: interaction.guildId });
  const tier = cfg?.subscriptionTier || 'free';

  if (PREMIUM_ONLY_PLATFORMS.has(platform) && !isPremiumOrHigher(tier)) {
    return interaction.reply({
      embeds: [errEmbed('Контент-подписки', `Платформа **${platform}** доступна только для Premium/Partner.`)],
      ephemeral: true
    });
  }

  const doc = await ContentSubscription.create({
    guildId: interaction.guildId,
    platform,
    sourceId,
    channelId: channel.id,
    mentionRoleId: mentionRole?.id || null,
    enabled: true
  });

  return interaction.reply({
    embeds: [okEmbed('Подписка добавлена', `ID: **${doc.id}**\nПлатформа: **${platform}**\nИсточник: **${sourceId}**\nКанал: <#${channel.id}>`)],
    ephemeral: true
  });
}

export async function listContentSubscriptions(interaction) {
  const docs = await ContentSubscription.find({ guildId: interaction.guildId }).sort({ createdAt: -1 }).limit(50);

  if (!docs.length) {
    return interaction.reply({ embeds: [infoEmbed('Контент-подписки', 'Подписок пока нет.')], ephemeral: true });
  }

  const lines = docs.map((doc, i) => `${i + 1}. **${doc.platform}** | ${doc.sourceId} | <#${doc.channelId}> | ID: ${doc.id}`);
  return interaction.reply({ embeds: [infoEmbed('Список подписок', lines.join('\n'))], ephemeral: true });
}

export async function removeContentSubscription(interaction) {
  const id = interaction.options.getString('id', true);
  const doc = await ContentSubscription.findOneAndDelete({ _id: id, guildId: interaction.guildId });

  if (!doc) {
    return interaction.reply({ embeds: [errEmbed('Контент-подписки', 'Подписка не найдена.')], ephemeral: true });
  }

  return interaction.reply({ embeds: [okEmbed('Подписка удалена', `Удалена подписка ${doc.platform} (${doc.sourceId}).`)], ephemeral: true });
}

async function processSubscription(client, sub, forceNotify = false) {
  const latest = await fetchLatestContent(sub.platform, sub.sourceId);
  if (!latest?.id) return;

  if (!forceNotify && sub.lastContentId === latest.id) return;

  const channel = await client.channels.fetch(sub.channelId).catch(() => null);
  if (!channel?.isTextBased()) return;

  const mention = sub.mentionRoleId ? `<@&${sub.mentionRoleId}>\n` : '';
  await channel.send({
    content: mention || undefined,
    embeds: [
      okEmbed(
        `🆕 Новый контент: ${sub.platform.toUpperCase()}`,
        `Источник: **${sub.sourceId}**\nЗаголовок: **${latest.title}**\nСсылка: ${latest.link || 'не указана'}\nДата: ${latest.publishedAt}`
      )
    ]
  });

  sub.lastContentId = latest.id;
  await sub.save();
}

export async function checkNowContent(interaction) {
  const id = interaction.options.getString('id', true);
  const sub = await ContentSubscription.findOne({ _id: id, guildId: interaction.guildId });
  if (!sub) {
    return interaction.reply({ embeds: [errEmbed('Контент-подписки', 'Подписка не найдена.')], ephemeral: true });
  }

  await interaction.deferReply({ ephemeral: true });
  await processSubscription(interaction.client, sub, true);
  return interaction.editReply({ embeds: [okEmbed('Проверка выполнена', `Подписка ${sub.platform}/${sub.sourceId} обработана.`)] });
}

export function startContentNotifier(client) {
  const intervalMs = 5 * 60 * 1000;

  setInterval(async () => {
    const subs = await ContentSubscription.find({ enabled: true }).limit(300);
    for (const sub of subs) {
      try {
        await processSubscription(client, sub, false);
      } catch {
        continue;
      }
    }
  }, intervalMs);
}
