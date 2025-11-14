const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      minlength: [2, 'Service title must be at least 2 characters long'],
      maxlength: [100, 'Service title cannot exceed 100 characters']
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      minlength: [10, 'Service description must be at least 10 characters long'],
      maxlength: [1000, 'Service description cannot exceed 1000 characters']
    },
    category: {
      type: String,
      required: [true, 'Service category is required'],
      enum: {
        values: [
          'book-pandit',
          'pooja-samagri',
          'decoration',
          'catering',
          'venue',
          'astrology',
          'wedding',
          'puja',
          'havan',
          'yagna',
          'photography',
          'music',
          'priest-services',
          'ritual-services',
          'other'
        ],
        message: 'Category must be one of: book-pandit, pooja-samagri, decoration, catering, venue, astrology, wedding, puja, havan, yagna, photography, music, priest-services, ritual-services, other'
      }
    },
    price: {
      type: Number,
      required: [true, 'Service price is required'],
      min: [0, 'Price cannot be negative']
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR']
    },
    duration: {
      type: String,
      required: [true, 'Service duration is required'],
      trim: true
    },
    image: {
      type: String,
      trim: true,
      default: ''
    },
    images: [
      {
        type: String,
        trim: true
      }
    ],
    availability: {
      type: Boolean,
      default: true
    },
    location: {
      type: String,
      required: [true, 'Service location is required'],
      trim: true
    },
    features: [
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
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Service provider is required']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true } // handles createdAt and updatedAt automatically
);

// Indexes for performance
serviceSchema.index({ title: 'text', description: 'text', tags: 'text' });
serviceSchema.index({ category: 1 });
serviceSchema.index({ location: 1 });
serviceSchema.index({ price: 1 });
serviceSchema.index({ 'rating.average': -1 });

// Virtual field
serviceSchema.virtual('formattedPrice').get(function () {
  return `${this.currency} ${this.price}`;
});

// Static methods
serviceSchema.statics.findByCategory = function (category) {
  return this.find({ category, isActive: true, availability: true });
};

serviceSchema.statics.searchServices = function (query) {
  return this.find({
    $text: { $search: query },
    isActive: true,
    availability: true
  });
};

module.exports = mongoose.model('Service', serviceSchema);
