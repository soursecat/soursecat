import mongoose from 'mongoose';

const characterSessionSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    userId: { type: String, index: true },
    characterId: { type: String, required: true }
  },
  { timestamps: true }
);

characterSessionSchema.index({ guildId: 1, userId: 1 }, { unique: true });

export const CharacterSession = mongoose.model('CharacterSession', characterSessionSchema);
