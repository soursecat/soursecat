import mongoose from 'mongoose';

const guildConfigSchema = new mongoose.Schema(
  {
    guildId: { type: String, unique: true, index: true },
    language: { type: String, default: 'ru' },
    subscriptionTier: {
      type: String,
      enum: ['free', 'premium', 'partner'],
      default: 'free'
    },
    economyBonusPercent: { type: Number, default: 0 },
    interserverGroupCode: { type: String, default: null }
  },
  { timestamps: true }
);

export const GuildConfig = mongoose.model('GuildConfig', guildConfigSchema);
