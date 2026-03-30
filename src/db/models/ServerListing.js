import mongoose from 'mongoose';

const serverCommentSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    text: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const serverListingSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, maxlength: 100 },
    avatarUrl: { type: String, default: null },
    bannerUrl: { type: String, default: null },
    description: { type: String, required: true, maxlength: 1000 },
    rating: { type: Number, default: 0, min: -100, max: 100 },
    boostLevel: { type: Number, default: 0, min: 0, max: 100 },
    comments: { type: [serverCommentSchema], default: [] }
  },
  { timestamps: true }
);

export const ServerListing = mongoose.model('ServerListing', serverListingSchema);
