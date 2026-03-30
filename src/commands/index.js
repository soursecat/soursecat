import { pingCommand } from './ping.js';
import { panelCommand } from './panel.js';
import { registerCommand } from './register.js';
import { authorizationCommand } from './authorization.js';
import { musicCommand } from './music.js';
import { aiCommand } from './ai.js';
import { templateCommand } from './template.js';
import { ticketCommand } from './ticket.js';
import { ticketPanelCommand } from './ticket-panel.js';
import { backupCommand } from './backup.js';
import { contentSubCommand } from './content-sub.js';
import { characterCommand } from './character.js';
import { docsCommand } from './docs.js';
import { tariffCommand } from '../features/tariffs.js';
import { monitorCommand } from '../features/serverMonitor.js';
import { giveawayCommand } from '../features/giveaways.js';
import { gtaOrgCommand, gtaFamilyCommand } from '../features/gtaModule.js';

export const commandModules = [
  pingCommand,
  panelCommand,
  registerCommand,
  authorizationCommand,
  musicCommand,
  aiCommand,
  templateCommand,
  ticketCommand,
  ticketPanelCommand,
  backupCommand,
  contentSubCommand,
  characterCommand,
  docsCommand,
  tariffCommand,
  monitorCommand,
  giveawayCommand,
  gtaOrgCommand,
  gtaFamilyCommand
];

export const commandJson = commandModules.map((command) => command.data.toJSON());
