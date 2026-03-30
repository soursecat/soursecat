import { REST, Routes } from 'discord.js';
import { env } from './config/env.js';
import { commandJson } from './commands/index.js';

const rest = new REST({ version: '10' }).setToken(env.token);

await rest.put(Routes.applicationCommands(env.botId), { body: commandJson });
console.log(`Slash-команды зарегистрированы: ${commandJson.length}`);
