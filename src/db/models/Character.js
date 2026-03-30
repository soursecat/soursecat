import mongoose from 'mongoose';

const characterSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    creatorId: { type: String, index: true },
    name: { type: String, required: true },
    avatarUrl: { type: String, required: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: ['games', 'movie_tv', 'celebrities', 'anime', 'other'],
      required: true
    },
    universe: { type: String, default: '' },
    biography: { type: String, default: '' },
    traits: { type: String, default: '' },
    loves: { type: String, default: '' },
    hates: { type: String, default: '' },
    facts: { type: String, default: '' },
    responseLength: {
      type: String,
      enum: ['short', 'medium', 'long', 'very_long'],
      default: 'medium'
    },
    behavior: {
      type: String,
      enum: ['disinterested', 'neutral', 'curious'],
      default: 'neutral'
    },
    vulgarity: {
      type: String,
      enum: ['polite', 'neutral', 'rude'],
      default: 'neutral'
    },
    safety: {
      type: String,
      enum: ['safe', 'neutral', 'nsfw_plus'],
      default: 'safe'
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'private'
    }
  },
  { timestamps: true }
);

characterSchema.index({ guildId: 1, name: 1 });

export const Character = mongoose.model('Character', characterSchema);
