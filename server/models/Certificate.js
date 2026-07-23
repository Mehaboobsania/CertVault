const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  platform: { type: String, trim: true, default: 'Unknown' },
  date: { type: String },
  source: {
    type: String,
    enum: ['gmail', 'linkedin', 'upload', 'manual'],
    required: true
  },
  hash: { type: String, required: true },
  rawData: { type: mongoose.Schema.Types.Mixed },
  fileUrl: { type: String },
  description: { type: String }
}, { timestamps: true });

certificateSchema.index({ userId: 1, hash: 1 }, { unique: true });

module.exports = mongoose.model('Certificate', certificateSchema);
