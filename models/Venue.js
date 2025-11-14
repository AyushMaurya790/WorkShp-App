const mongoose = require('mongoose');

const venueSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Venue name is required'],
    trim: true,
  },
  category: {
    type: String,
    enum: ['Marriage Hall', 'Banquet', 'Outdoor', 'Temple'],
    required: [true, 'Category is required'],
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
  },
  city: {
    type: String,
    required: [true, 'City is required'],
  },
  pricePerDay: {
    type: Number,
    required: [true, 'Price per day is required'],
  },
  rating: {
    type: Number,
    default: 0,
  },
  reviewCount: {
    type: Number,
    default: 0,
  },
  image: {
    type: String,
    required: [true, 'Image URL is required'],
  },
  about: {
    type: String,
    trim: true,
  },
  amenities: [
    {
      type: String,
      enum: ['parking', 'ac', 'stage', 'catering', 'rooms', 'sound'],
    },
  ],
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Venue', venueSchema);
