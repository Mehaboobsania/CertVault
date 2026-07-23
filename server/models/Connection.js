const mongoose = require('mongoose');

const connectionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  platform: {
    type: String,
    required: true,
    enum: ['gmail', 'linkedin', 'manual', 'upload', 'coursera', 'udemy']
  },
  status: { type: String, enum: ['connected', 'disconnected'], default: 'disconnected' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  connectedAt: { type: Date },
  lastSyncedAt: { type: Date }
}, { timestamps: true });

connectionSchema.index({ userId: 1, platform: 1 }, { unique: true });

module.exports = mongoose.model('Connection', connectionSchema);
