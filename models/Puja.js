const mongoose = require('mongoose');

const pujaSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Puja name is required'],
    trim: true,
    minlength: [2, 'Puja name must be at least 2 characters long'],
    maxlength: [100, 'Puja name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Puja description is required'],
    trim: true,
    minlength: [10, 'Puja description must be at least 10 characters long'],
    maxlength: [2000, 'Puja description cannot exceed 2000 characters']
  },
  category: {
    type: String,
    required: [true, 'Puja category is required'],
    enum: {
      values: ['daily', 'festival', 'season', 'special'],
      message: 'Category must be one of: daily, festival, season, special'
    }
  },
  type: {
    type: String,
    required: [true, 'Puja type is required'],
    enum: {
      values: ['narayan', 'grih-pravesh', 'ganesh', 'lakshmi', 'durga', 'shiva', 'hanuman', 'saraswati', 'other'],
      message: 'Puja type must be valid'
    }
  },
  price: {
    type: Number,
    required: [true, 'Puja price is required'],
    min: [0, 'Price cannot be negative']
  },
  currency: {
    type: String,
    default: 'INR',
    enum: ['INR', 'USD', 'EUR']
  },
  duration: {
    hours: {
      type: Number,
      required: [true, 'Duration hours is required'],
      min: 0
    },
    minutes: {
      type: Number,
      default: 0,
      min: 0,
      max: 59
    }
  },
  image: {
    type: String,
    required: [true, 'Puja image is required'],
    trim: true
  },
  images: [{
    type: String,
    trim: true
  }],
  materials: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: String,
      required: true,
      trim: true
    },
    isOptional: {
      type: Boolean,
      default: false
    }
  }],
  procedures: [{
    step: {
      type: Number,
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    duration: {
      type: String,
      trim: true
    }
  }],
  benefits: [{
    type: String,
    trim: true
  }],
  bestTime: {
    type: String,
    trim: true,
    default: 'Morning'
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'yearly', 'on-demand'],
    default: 'on-demand'
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  panditRequired: {
    type: Boolean,
    default: true
  },
  homeService: {
    available: {
      type: Boolean,
      default: true
    },
    additionalCost: {
      type: Number,
      default: 0
    }
  },
  templeService: {
    available: {
      type: Boolean,
      default: false
    },
    temples: [{
      name: String,
      location: String,
      additionalCost: Number
    }]
  },
  seasonalAvailability: {
    type: [String],
    enum: ['spring', 'summer', 'monsoon', 'autumn', 'winter', 'all'],
    default: ['all']
  },
  festivalDates: [{
    year: Number,
    date: Date,
    description: String
  }],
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
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isPopular: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
pujaSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for better search performance
pujaSchema.index({ name: 'text', description: 'text', tags: 'text' });
pujaSchema.index({ category: 1 });
pujaSchema.index({ type: 1 });
pujaSchema.index({ price: 1 });
pujaSchema.index({ 'rating.average': -1 });
pujaSchema.index({ isPopular: -1 });

// Virtual for formatted price
pujaSchema.virtual('formattedPrice').get(function() {
  return `₹${this.price}`;
});

// Virtual for formatted duration
pujaSchema.virtual('formattedDuration').get(function() {
  const hours = this.duration.hours;
  const minutes = this.duration.minutes;
  
  if (hours === 0 && minutes === 0) return 'Not specified';
  if (hours === 0) return `${minutes} minutes`;
  if (minutes === 0) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  
  return `${hours} ${hours === 1 ? 'hour' : 'hours'} ${minutes} minutes`;
});

// Static method to find pujas by category
pujaSchema.statics.findByCategory = function(category) {
  return this.find({ category, isActive: true });
};

// Static method to find popular pujas
pujaSchema.statics.findPopular = function() {
  return this.find({ isPopular: true, isActive: true }).sort({ 'rating.average': -1 });
};

// Static method to search pujas
pujaSchema.statics.searchPujas = function(query) {
  return this.find({
    $text: { $search: query },
    isActive: true
  });
};

module.exports = mongoose.model('Puja', pujaSchema);