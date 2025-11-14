const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  sender: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  receiver: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  message: { 
    type: String 
  },
  messageType: { 
    type: String, 
    enum: ['text', 'image', 'audio', 'video', 'document'], 
    default: 'text' 
  },
  mediaUrl: { 
    type: String 
  }, // URL for image/audio/video files
  isDeleted: { 
    type: Boolean, 
    default: false 
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  timestamp: { 
    type: Date, 
    default: Date.now 
  }
}, {
  timestamps: true
});

// Index for faster queries
chatSchema.index({ sender: 1, receiver: 1, timestamp: -1 });
chatSchema.index({ receiver: 1, isRead: 1 });

// Virtual for formatted timestamp
chatSchema.virtual('formattedTimestamp').get(function() {
  return this.timestamp.toLocaleString();
});

// Method to mark as read
chatSchema.methods.markAsRead = async function() {
  this.isRead = true;
  this.readAt = new Date();
  return await this.save();
};

module.exports = mongoose.model('Chat', chatSchema);
