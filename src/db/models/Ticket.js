import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    channelId: { type: String, index: true, unique: true },
    creatorId: { type: String, index: true },
    topic: { type: String, required: true },
    description: { type: String, required: true },
    language: { type: String, default: 'ru' },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    closedBy: { type: String, default: null }
  },
  { timestamps: true }
);

export const Ticket = mongoose.model('Ticket', ticketSchema);
