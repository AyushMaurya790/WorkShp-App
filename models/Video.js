const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date },
  duration: { type: Number }
});

module.exports = mongoose.model('Video', videoSchema);
