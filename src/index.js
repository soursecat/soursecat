import { ActivityType, Client, Collection, GatewayIntentBits } from 'discord.js';
import { env } from './config/env.js';
import { connectMongo } from './db/connect.js';
import { registerInteractionCreate } from './events/interactionCreate.js';
import { registerGuildCreate, syncCommandsForAllGuilds } from './events/guildCreate.js';
import { registerSecurityEvents } from './features/security.js';
import { startContentNotifier } from './features/contentNotifier.js';
import { registerTariffWatcher } from './features/tariffs.js';
import { startGiveawayWatcher } from './features/giveaways.js';
import { commandModules } from './commands/index.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent
  ]
});

client.commands = new Collection();
for (const command of commandModules) {
  client.commands.set(command.data.name, command);
}

registerInteractionCreate(client);
registerGuildCreate(client);
registerSecurityEvents(client);
startContentNotifier(client);
registerTariffWatcher(client);
startGiveawayWatcher(client);

client.once('ready', async () => {
  console.log(`Бот запущен: ${client.user.tag}`);
  client.user.setPresence({
    activities: [{ name: `${env.statusEmoji} ${env.statusText}`, type: ActivityType.Watching }],
    status: 'online'
  });

  await syncCommandsForAllGuilds(client);
});

await connectMongo();
await client.login(env.token);
