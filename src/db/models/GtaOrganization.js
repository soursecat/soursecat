import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    rank: { type: String, required: true },
    reprimands: { type: Number, default: 0 },
    blacklisted: { type: Boolean, default: false }
  },
  { _id: false }
);

const gtaOrganizationSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    projectName: { type: String, required: true, index: true },
    name: { type: String, required: true },
    tag: { type: String, required: true },
    description: { type: String, required: true },
    group: { type: String, enum: ['government', 'commercial', 'criminal'], required: true },
    ranks: { type: [String], default: [] },
    type: { type: String, enum: ['open', 'closed'], default: 'open' },
    leaderId: { type: String, default: null },
    adminIds: { type: [String], default: [] },
    employees: { type: [employeeSchema], default: [] },
    departments: { type: [String], default: [] },
    transport: { type: [String], default: [] },
    storeItems: { type: [String], default: [] },
    commonFund: { type: Number, default: 0 }
  },
  { timestamps: true }
);

gtaOrganizationSchema.index({ guildId: 1, projectName: 1, name: 1 }, { unique: true });

export const GtaOrganization = mongoose.model('GtaOrganization', gtaOrganizationSchema);
