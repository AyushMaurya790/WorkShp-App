const mongoose = require('mongoose');

const panditSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required']
  },
  displayName: {
    type: String,
    required: [true, 'Display name is required'],
    trim: true,
    maxlength: [100, 'Display name cannot exceed 100 characters']
  },
  specialization: [{
    type: String,
    enum: ['wedding', 'grih-pravesh', 'festivals', 'daily-puja', 'special-occasions', 'all'],
    default: ['all']
  }],
  experience: {
    years: {
      type: Number,
      required: [true, 'Experience years is required'],
      min: [0, 'Experience cannot be negative']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Experience description cannot exceed 500 characters']
    }
  },
  languages: [{
    type: String,
    required: true,
    trim: true
  }],
  location: {
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    serviceAreas: [{
      type: String,
      trim: true
    }]
  },
  availability: {
    isAvailable: {
      type: Boolean,
      default: true
    },
    workingDays: [{
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    }],
    workingHours: {
      start: {
        type: String,
        default: '06:00'
      },
      end: {
        type: String,
        default: '20:00'
      }
    }
  },
  pricing: {
    baseCharge: {
      type: Number,
      required: [true, 'Base charge is required'],
      min: [0, 'Base charge cannot be negative']
    },
    travelCharge: {
      type: Number,
      default: 0,
      min: [0, 'Travel charge cannot be negative']
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR']
    }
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
  completedBookings: {
    type: Number,
    default: 0,
    min: 0
  },
  profileImage: {
    type: String,
    trim: true,
    default: ''
  },
  certificates: [{
    name: String,
    issuer: String,
    year: Number,
    image: String
  }],
  bio: {
    type: String,
    trim: true,
    maxlength: [1000, 'Bio cannot exceed 1000 characters']
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
panditSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for better search performance
panditSchema.index({ 'location.city': 1 });
panditSchema.index({ 'location.state': 1 });
panditSchema.index({ specialization: 1 });
panditSchema.index({ 'rating.average': -1 });
panditSchema.index({ 'availability.isAvailable': 1 });
panditSchema.index({ isActive: 1 });

// Virtual for formatted base charge
panditSchema.virtual('formattedBaseCharge').get(function() {
  return `₹${this.pricing.baseCharge}`;
});

// Static method to find available pandits
panditSchema.statics.findAvailable = function(city, specialization) {
  const query = {
    isActive: true,
    'availability.isAvailable': true
  };
  
  if (city) {
    query.$or = [
      { 'location.city': new RegExp(city, 'i') },
      { 'location.serviceAreas': new RegExp(city, 'i') }
    ];
  }
  
  if (specialization && specialization !== 'all') {
    query.specialization = { $in: [specialization, 'all'] };
  }
  
  return this.find(query).populate('user', 'fullName email');
};

// Static method to find top-rated pandits
panditSchema.statics.findTopRated = function(limit = 10) {
  return this.find({
    isActive: true,
    'availability.isAvailable': true
  })
  .sort({ 'rating.average': -1, completedBookings: -1 })
  .limit(limit)
  .populate('user', 'fullName email');
};

module.exports = mongoose.model('Pandit', panditSchema);