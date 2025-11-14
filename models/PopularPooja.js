const mongoose = require('mongoose');

const popularPoojaSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required for this pooja']
  },

  title: {
    type: String,
    required: [true, 'Popular pooja title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },

  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },

  image: {
    type: String,
    default: 'https://via.placeholder.com/400x300?text=Popular+Pooja'
  },

  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'festival',
      'daily',
      'special',
      'seasonal',
      'wedding',
      'griha-pravesh',
      'navratri',
      'diwali',
      'karva-chauth'
    ]
  },

  relatedPuja: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Puja',
    default: null
  },

  benefits: {
    type: [String],
    default: []
  },

  occasion: {
    type: String,
    default: ''
  },

  duration: {
    type: String,
    default: '1-2 hours'
  },

  popularityScore: {
    type: Number,
    default: 0
  },

  bookingCount: {
    type: Number,
    default: 0
  },

  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },

  isActive: {
    type: Boolean,
    default: true
  },

  isFeatured: {
    type: Boolean,
    default: false
  },

  displayOrder: {
    type: Number,
    default: 0
  },

  tags: {
    type: [String],
    default: []
  },

  price: {
    min: { type: Number, default: 0 },
    max: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' }
  },

  availability: {
    isAvailable: { type: Boolean, default: true },
    seasonalAvailability: { type: Array, default: [] }
  }

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ✅ Safe virtual - no crash even if price is missing
popularPoojaSchema.virtual('priceRange').get(function () {
  const min = this.price?.min ?? 0;
  const max = this.price?.max ?? 0;

  if (min === max) return `₹${min}`;
  return `₹${min} - ₹${max}`;
});

// ✅ Safety check before saving
popularPoojaSchema.pre('save', function (next) {
  if (!this.user || !mongoose.Types.ObjectId.isValid(this.user)) {
    return next(new Error('Invalid or missing user reference'));
  }
  next();
});

module.exports = mongoose.model('PopularPooja', popularPoojaSchema);
