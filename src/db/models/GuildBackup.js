import mongoose from 'mongoose';

const guildBackupSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    createdBy: { type: String, index: true },
    name: { type: String, required: true },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);

guildBackupSchema.index({ guildId: 1, createdAt: -1 });

export const GuildBackup = mongoose.model('GuildBackup', guildBackupSchema);
