const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required']
  },
  
  // ✅ Flexible Product Booking System
  productType: {
    type: String,
    required: [true, 'Product type is required'],
    enum: ['puja', 'service', 'catering', 'venue', 'decoration', 'samagri', 'special-ritual', 'popular-pooja'],
    lowercase: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Product ID is required'],
    refPath: 'productModel'
  },
  productModel: {
    type: String,
    required: true,
    enum: ['Puja', 'Service', 'Catering', 'Venue', 'Decoration', 'Samagri', 'SpecialRitual', 'PopularPooja']
  },
  
  // ✅ Legacy fields (optional for backward compatibility)
  puja: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Puja'
  },
  pandit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pandit'
  },
  bookingDetails: {
    date: {
      type: Date,
      required: [true, 'Booking date is required']
    },
    time: {
      type: String,
      required: [true, 'Booking time is required'],
      trim: true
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
    location: {
      type: {
        type: String,
        enum: ['home', 'temple', 'other'],
        required: [true, 'Location type is required']
      },
      address: {
        street: String,
        city: {
          type: String,
          required: [true, 'City is required']
        },
        state: {
          type: String,
          required: [true, 'State is required']
        },
        pincode: {
          type: String,
          required: [true, 'Pincode is required']
        },
        landmark: String
      },
      coordinates: {
        latitude: Number,
        longitude: Number
      }
    }
  },
  samagri: {
    selected: [{
      item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Samagri',
        required: true
      },
      quantity: {
        type: Number,
        required: true,
        min: 1
      },
      price: {
        type: Number,
        required: true,
        min: 0
      }
    }],
    totalCost: {
      type: Number,
      default: 0,
      min: 0
    },
    providedByPandit: {
      type: Boolean,
      default: false
    }
  },
  pricing: {
    pujaCharges: {
      type: Number,
      required: [true, 'Puja charges are required'],
      min: 0
    },
    samagriCharges: {
      type: Number,
      default: 0,
      min: 0
    },
    travelCharges: {
      type: Number,
      default: 0,
      min: 0
    },
    additionalCharges: {
      type: Number,
      default: 0,
      min: 0
    },
    discount: {
      type: Number,
      default: 0,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: 0
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR']
    }
  },
  payment: {
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partial'],
      default: 'pending'
    },
    method: {
      type: String,
      enum: ['card', 'upi', 'netbanking', 'wallet', 'cash', 'other', 'pending'],
      default: 'pending'
    },
    transactionId: {
      type: String,
      trim: true
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    paidAt: Date,
    paymentGateway: {
      type: String,
      enum: ['razorpay', 'stripe', 'paytm', 'phonepe', 'other']
    }
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  specialInstructions: {
    type: String,
    trim: true,
    maxlength: [1000, 'Special instructions cannot exceed 1000 characters']
  },
  contactDetails: {
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true
    },
    alternatePhone: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    }
  },
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Feedback comment cannot exceed 500 characters']
    },
    submittedAt: Date
  },
  timeline: {
    bookedAt: {
      type: Date,
      default: Date.now
    },
    confirmedAt: Date,
    startedAt: Date,
    completedAt: Date,
    cancelledAt: Date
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
bookingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate total amount before saving
bookingSchema.pre('save', function(next) {
  this.pricing.totalAmount = 
    this.pricing.pujaCharges + 
    this.pricing.samagriCharges + 
    this.pricing.travelCharges + 
    this.pricing.additionalCharges - 
    this.pricing.discount;
  next();
});

// Index for better query performance
bookingSchema.index({ user: 1 });
bookingSchema.index({ puja: 1 });
bookingSchema.index({ 'bookingDetails.date': 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ 'payment.status': 1 });
bookingSchema.index({ createdAt: -1 });

// Virtual for formatted total amount
bookingSchema.virtual('formattedTotalAmount').get(function() {
  return `₹${this.pricing.totalAmount}`;
});

// Virtual for booking reference number
bookingSchema.virtual('referenceNumber').get(function() {
  return `PJ${this.createdAt.getFullYear()}${String(this.createdAt.getMonth() + 1).padStart(2, '0')}${this._id.toString().slice(-6).toUpperCase()}`;
});

// Static method to find bookings by user
bookingSchema.statics.findByUser = function(userId, status) {
  const query = { user: userId };
  if (status) query.status = status;
  
  return this.find(query)
    .populate('puja', 'name category type image price')
    .populate('user', 'fullName email')
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Booking', bookingSchema);
