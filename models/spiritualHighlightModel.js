const mongoose = require('mongoose');

const spiritualHighlightSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  shloka: {
    type: String,
    required: [true, 'Shloka is required'],
    trim: true,
  },
  translation: {
    type: String,
    required: [true, 'Translation is required'],
    trim: true,
  },
  message: {
    type: String,
    default: 'Recite with devotion',
  },
  image: {
    type: String, // Image URL or local file path
    required: [true, 'Image is required'],
  },
  likes: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Optional - store which user liked
    }
  ],
  likeCount: {
    type: Number,
    default: 0,
  },
  date: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('SpiritualHighlight', spiritualHighlightSchema);
