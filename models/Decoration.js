const mongoose = require('mongoose');

const decorationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Decoration name is required'],
    trim: true
  },
  category: {
    type: String,
    enum: [
      'Traditional',
      'Modern',
      'Lighting',
      'Wedding',
      'Birthday',
      'Festive',
      'Corporate',
      'Custom'
    ],
    required: [true, 'Category is required']
  },
  description: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Starting price is required']
  },
  image: {
    type: String,
    required: [true, 'Image URL is required']
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Decoration', decorationSchema);
