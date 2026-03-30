import mongoose from 'mongoose';

const tariffRoleStateSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    guildId: { type: String, required: true, index: true },
    tier: { type: String, enum: ['free', 'premium', 'partner'], default: 'free' },
    lastNotifiedTier: { type: String, enum: ['free', 'premium', 'partner'], default: 'free' }
  },
  { timestamps: true }
);

tariffRoleStateSchema.index({ userId: 1, guildId: 1 }, { unique: true });

export const TariffRoleState = mongoose.model('TariffRoleState', tariffRoleStateSchema);
