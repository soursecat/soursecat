import mongoose from 'mongoose';

const tariffBindingSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true, unique: true },
    ownerId: { type: String, required: true, index: true },
    tier: { type: String, enum: ['premium', 'partner'], required: true },
    status: { type: String, enum: ['active', 'canceled'], default: 'active' },
    sourceRoleId: { type: String, default: null },
    activatedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export const TariffBinding = mongoose.model('TariffBinding', tariffBindingSchema);
