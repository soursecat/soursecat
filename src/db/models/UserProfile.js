import mongoose from 'mongoose';

const userProfileSchema = new mongoose.Schema(
  {
    userId: { type: String, index: true },
    guildId: { type: String, index: true },
    exp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    birthday: { type: Date, default: null },
    bankBalance: { type: Number, default: 0 },
    walletBalance: { type: Number, default: 0 },
    taxDebt: { type: Number, default: 0 },
    loanBlocked: { type: Boolean, default: false }
  },
  { timestamps: true }
);

userProfileSchema.index({ userId: 1, guildId: 1 }, { unique: true });

export const UserProfile = mongoose.model('UserProfile', userProfileSchema);
