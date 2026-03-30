import mongoose from 'mongoose';

const giveawaySchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    channelId: { type: String, required: true },
    messageId: { type: String, default: null },
    prize: { type: String, required: true },
    winnersCount: { type: Number, required: true, min: 1, max: 20 },
    createdBy: { type: String, required: true },
    endsAt: { type: Date, required: true, index: true },
    participants: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'ended', 'canceled'], default: 'active', index: true }
  },
  { timestamps: true }
);

export const Giveaway = mongoose.model('Giveaway', giveawaySchema);
