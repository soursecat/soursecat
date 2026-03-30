import mongoose from 'mongoose';

const gameBindingSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    userId: { type: String, index: true },
    game: { type: String, enum: ['gta', 'cs', 'minecraft'], required: true },
    projectName: { type: String, required: true },
    nickname: { type: String, required: true },
    accountId: { type: String, required: true },
    phone: { type: String, default: null },
    steamUrl: { type: String, default: null },
    verified: { type: Boolean, default: false }
  },
  { timestamps: true }
);

gameBindingSchema.index({ guildId: 1, userId: 1, game: 1, projectName: 1 }, { unique: true });

export const GameBinding = mongoose.model('GameBinding', gameBindingSchema);
