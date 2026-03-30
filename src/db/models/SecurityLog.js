import mongoose from 'mongoose';

const securityLogSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    userId: { type: String, index: true },
    type: {
      type: String,
      enum: ['ddos_rate_limit', 'automod_badword', 'automod_link_spam', 'automod_mass_mention'],
      required: true
    },
    details: { type: String, default: '' }
  },
  { timestamps: true }
);

export const SecurityLog = mongoose.model('SecurityLog', securityLogSchema);
