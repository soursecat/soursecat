import mongoose from 'mongoose';

const familyMemberSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    rank: { type: String, required: true },
    blacklisted: { type: Boolean, default: false }
  },
  { _id: false }
);

const gtaFamilySchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    projectName: { type: String, required: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    type: { type: String, enum: ['open', 'closed'], default: 'open' },
    leaderId: { type: String, required: true },
    members: { type: [familyMemberSchema], default: [] },
    departments: { type: [String], default: [] },
    transport: { type: [String], default: [] },
    storeItems: { type: [String], default: [] },
    marketplace: { type: [String], default: [] },
    linkedFamilies: { type: [String], default: [] },
    eventReminderText: { type: String, default: '' },
    commonFund: { type: Number, default: 0 }
  },
  { timestamps: true }
);

gtaFamilySchema.index({ guildId: 1, projectName: 1, name: 1 }, { unique: true });

export const GtaFamily = mongoose.model('GtaFamily', gtaFamilySchema);
