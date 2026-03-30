import { EmbedBuilder } from 'discord.js';

export const okEmbed = (title, description) =>
  new EmbedBuilder()
    .setColor(0x2ecc71)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();

export const errEmbed = (title, description) =>
  new EmbedBuilder()
    .setColor(0xe74c3c)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();

export const infoEmbed = (title, description) =>
  new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
