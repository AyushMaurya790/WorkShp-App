const mongoose = require('mongoose');

const callSchema = new mongoose.Schema({
  caller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['missed', 'answered', 'declined'], default: 'missed' },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Call', callSchema);
