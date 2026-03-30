import mongoose from 'mongoose';

const contentSubscriptionSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    platform: {
      type: String,
      enum: ['youtube', 'twitch', 'tiktok', 'trovo', 'vk', 'kick', 'reddit'],
      required: true
    },
    sourceId: { type: String, required: true },
    channelId: { type: String, required: true },
    mentionRoleId: { type: String, default: null },
    enabled: { type: Boolean, default: true },
    lastContentId: { type: String, default: null }
  },
  { timestamps: true }
);

contentSubscriptionSchema.index({ guildId: 1, platform: 1, sourceId: 1, channelId: 1 }, { unique: true });

export const ContentSubscription = mongoose.model('ContentSubscription', contentSubscriptionSchema);
