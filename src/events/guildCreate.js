import { REST, Routes } from 'discord.js';
import { env } from '../config/env.js';
import { commandJson } from '../commands/index.js';

async function registerGuildCommands(guildId) {
  const rest = new REST({ version: '10' }).setToken(env.token);
  await rest.put(Routes.applicationGuildCommands(env.botId, guildId), { body: commandJson });
}

export function registerGuildCreate(client) {
  client.on('guildCreate', async (guild) => {
    try {
      await registerGuildCommands(guild.id);
      console.log(`Команды зарегистрированы для нового сервера: ${guild.name} (${guild.id})`);
    } catch (error) {
      console.error(`Не удалось зарегистрировать команды на новом сервере ${guild.id}:`, error.message);
    }
  });
}

export async function syncCommandsForAllGuilds(client) {
  const guilds = await client.guilds.fetch();

  for (const [, oauthGuild] of guilds) {
    try {
      await registerGuildCommands(oauthGuild.id);
      console.log(`Синхронизация команд выполнена: ${oauthGuild.id}`);
    } catch (error) {
      console.error(`Ошибка синхронизации команд для ${oauthGuild.id}:`, error.message);
    }
  }
}
