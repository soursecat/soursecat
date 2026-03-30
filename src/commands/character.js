import { SlashCommandBuilder } from 'discord.js';
import {
  chatAsCharacter,
  createCharacter,
  deleteCharacter,
  listCharacters,
  setCharacter
} from '../features/characters.js';

export const characterCommand = {
  data: new SlashCommandBuilder()
    .setName('character')
    .setDescription('Система AI-персонажей через webhook')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Создать персонажа')
        .addStringOption((opt) => opt.setName('name').setDescription('Название персонажа').setRequired(true))
        .addStringOption((opt) => opt.setName('avatar').setDescription('Ссылка на аватар').setRequired(true))
        .addStringOption((opt) => opt.setName('description').setDescription('Описание (без влияния на AI)').setRequired(false))
        .addStringOption((opt) =>
          opt
            .setName('category')
            .setDescription('Категория')
            .setRequired(true)
            .addChoices(
              { name: 'Игры', value: 'games' },
              { name: 'Фильм и ТВ', value: 'movie_tv' },
              { name: 'Знаменитые люди', value: 'celebrities' },
              { name: 'Аниме', value: 'anime' },
              { name: 'Другое', value: 'other' }
            )
        )
        .addStringOption((opt) => opt.setName('universe').setDescription('Вселенная (без влияния на AI)').setRequired(false))
        .addStringOption((opt) => opt.setName('biography').setDescription('Биография (используется в AI)').setRequired(false))
        .addStringOption((opt) => opt.setName('traits').setDescription('Черты личности').setRequired(false))
        .addStringOption((opt) => opt.setName('loves').setDescription('Любит').setRequired(false))
        .addStringOption((opt) => opt.setName('hates').setDescription('Ненавидит').setRequired(false))
        .addStringOption((opt) => opt.setName('facts').setDescription('Факты').setRequired(false))
        .addStringOption((opt) =>
          opt
            .setName('response_length')
            .setDescription('Длина ответа')
            .setRequired(true)
            .addChoices(
              { name: 'Короткий (до 20 слов)', value: 'short' },
              { name: 'Средний (до 50 слов)', value: 'medium' },
              { name: 'Длинный (до 100 слов)', value: 'long' },
              { name: 'Очень длинный (до 200 слов)', value: 'very_long' }
            )
        )
        .addStringOption((opt) =>
          opt
            .setName('behavior')
            .setDescription('Поведение')
            .setRequired(true)
            .addChoices(
              { name: 'Незаинтересованный', value: 'disinterested' },
              { name: 'Нейтралитет', value: 'neutral' },
              { name: 'Любознательный', value: 'curious' }
            )
        )
        .addStringOption((opt) =>
          opt
            .setName('vulgarity')
            .setDescription('Уровень вульгарности')
            .setRequired(true)
            .addChoices(
              { name: 'Вежливый', value: 'polite' },
              { name: 'Нейтральный', value: 'neutral' },
              { name: 'Грубый', value: 'rude' }
            )
        )
        .addStringOption((opt) =>
          opt
            .setName('safety')
            .setDescription('Безопасно для работы')
            .setRequired(true)
            .addChoices(
              { name: 'Безопасно для работы', value: 'safe' },
              { name: 'Нейтрально', value: 'neutral' },
              { name: 'Небезопасно для работы (NSFW+)', value: 'nsfw_plus' }
            )
        )
        .addStringOption((opt) =>
          opt
            .setName('visibility')
            .setDescription('Поделиться персонажем')
            .setRequired(true)
            .addChoices(
              { name: 'Публичный', value: 'public' },
              { name: 'Личный', value: 'private' }
            )
        )
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Список персонажей'))
    .addSubcommand((sub) => sub.setName('set').setDescription('Установить персонажа').addStringOption((opt) => opt.setName('id').setDescription('ID персонажа').setRequired(true)))
    .addSubcommand((sub) => sub.setName('delete').setDescription('Удалить персонажа').addStringOption((opt) => opt.setName('id').setDescription('ID персонажа').setRequired(true)))
    .addSubcommand((sub) =>
      sub
        .setName('chat')
        .setDescription('Отправить сообщение как персонаж через webhook')
        .addStringOption((opt) => opt.setName('message').setDescription('Текст для персонажа').setRequired(true))
        .addStringOption((opt) => opt.setName('id').setDescription('ID персонажа (опционально)').setRequired(false))
    ),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return createCharacter(interaction);
    if (sub === 'list') return listCharacters(interaction);
    if (sub === 'set') return setCharacter(interaction);
    if (sub === 'delete') return deleteCharacter(interaction);
    if (sub === 'chat') return chatAsCharacter(interaction);
  }
};
