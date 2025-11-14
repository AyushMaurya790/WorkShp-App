// models/Samagri.js
const mongoose = require('mongoose');

const samagriSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Samagri name is required'],
    trim: true,
    minlength: [1, 'Name must be at least 1 character'],
    maxlength: [150, 'Name too long']
  },
  category: {
    type: String,
    required: true,
    enum: [
      'All Fruits',
      'Flowers',
      'Idols',
      'Sweets & Modak',
      'Oil',
      'Visarjan Items',
      'Dhoop Vati',
      'Other'
    ],
    default: 'Other'
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description too long']
  },
  price: {
    type: Number,
    min: [0, 'Price cannot be negative'],
    default: 0
  },
  quantity: {
    type: Number,
    min: [0, 'Quantity cannot be negative'],
    default: 0
  },
  unit: {
    type: String,
    trim: true,
    default: '' // e.g., 'kg', 'piece', 'packet'
  },
  images: [
    {
      url: { type: String, trim: true },
      alt: { type: String, trim: true }
    }
  ],
  tags: [{ type: String, trim: true }],
  favorites: {
    type: Boolean,
    default: false
  },
  available: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // optional - if you have users
    required: false
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Samagri', samagriSchema);
