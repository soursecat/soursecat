import mongoose from 'mongoose';

const gameServerSchema = new mongoose.Schema(
  {
    serverName: String,
    slots: Number,
    genre: String,
    ip: String
  },
  { _id: false }
);

const gameProjectSchema = new mongoose.Schema(
  {
    guildId: { type: String, index: true },
    game: {
      type: String,
      enum: ['gta5', 'gtamta', 'gtacrmp', 'gtasamp', 'cs2', 'csgo', 'css', 'cs16', 'minecraft'],
      required: true
    },
    projectName: { type: String, required: true },
    servers: { type: [gameServerSchema], default: [] }
  },
  { timestamps: true }
);

gameProjectSchema.index({ guildId: 1, game: 1, projectName: 1 }, { unique: true });

export const GameProject = mongoose.model('GameProject', gameProjectSchema);
