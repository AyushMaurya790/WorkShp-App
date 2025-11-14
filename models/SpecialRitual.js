const mongoose = require('mongoose');

const specialRitualSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Ritual name is required'],
    trim: true,
    minlength: [2, 'Ritual name must be at least 2 characters long'],
    maxlength: [150, 'Ritual name cannot exceed 150 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Wedding',
      'Gruhapravesh',
      'Naamkaran',
      'Upanayana',
      'Funeral',
      'Festival',
      'Puja',
      'Yagna',
      'Havan',
      'Astrology',
      'Other'
    ],
    default: 'Other'
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    minlength: [10, 'Description must be at least 10 characters long'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  duration: {
    type: String,
    required: [true, 'Duration is required'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  currency: {
    type: String,
    default: 'INR',
    enum: ['INR', 'USD', 'EUR']
  },
  image: {
    type: String,
    default: 'https://via.placeholder.com/400x300.png?text=Special+Ritual'
  },
  images: [
    {
      type: String,
      trim: true
    }
  ],
  benefits: [
    {
      type: String,
      trim: true
    }
  ],
  requirements: [
    {
      type: String,
      trim: true
    }
  ],
  samagriIncluded: {
    type: Boolean,
    default: false
  },
  panditRequired: {
    type: Number,
    default: 1,
    min: [1, 'At least 1 pandit is required']
  },
  location: {
    type: String,
    trim: true
  },
  available: {
    type: Boolean,
    default: true
  },
  featured: {
    type: Boolean,
    default: false
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  tags: [
    {
      type: String,
      trim: true,
      lowercase: true
    }
  ],
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required']
  }
}, { 
  timestamps: true 
});

// Indexes for performance
specialRitualSchema.index({ name: 'text', description: 'text', tags: 'text' });
specialRitualSchema.index({ category: 1 });
specialRitualSchema.index({ price: 1 });
specialRitualSchema.index({ 'rating.average': -1 });
specialRitualSchema.index({ user: 1 });

// Virtual field for formatted price
specialRitualSchema.virtual('formattedPrice').get(function () {
  return `${this.currency} ${this.price}`;
});

// Static methods
specialRitualSchema.statics.findByCategory = function (category) {
  return this.find({ category, available: true });
};

specialRitualSchema.statics.findFeatured = function () {
  return this.find({ featured: true, available: true }).sort({ 'rating.average': -1 });
};

module.exports = mongoose.model('SpecialRitual', specialRitualSchema);
