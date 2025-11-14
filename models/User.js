const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters long'],
      maxlength: [50, 'Full name cannot exceed 50 characters'],
      default: 'User'
    },

    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Invalid email'],
      default: undefined // fixes duplicate null issue
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Invalid phone number']
    },

    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false
    },

    otp: {
      type: String,
      select: false
    },

    otpExpire: {
      type: Date,
      select: false
    },

    role: {
      type: String,
      enum: ['user', 'pandit', 'admin', 'vendor'],
      default: 'user'
    },

    isActive: {
      type: Boolean,
      default: true
    },

    // ✅ FCM Token for push notifications
    fcmToken: {
      type: String,
      default: null
    },

    // ✅ Last seen and online status
    lastSeen: {
      type: Date,
      default: Date.now
    },

    isOnline: {
      type: Boolean,
      default: false
    },

    // ✅ Vendor-related relationships
    popularPoojas: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PopularPooja'
    }],

    pujas: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Puja'
    }],

    services: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service'
    }],

    // ✅ Add these three missing ones 👇
    caterings: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Catering'
    }],

    decorations: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Decoration'
    }],

    venues: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Venue'
    }],

    samagris: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Samagri'
    }],

    specialRituals: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SpecialRitual'
    }]
  },
  {
    timestamps: true
  }
);

// ✅ Hash password only when modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();

  try {
    this.password = await bcrypt.hash(this.password, 12);
    next();
  } catch (err) {
    next(err);
  }
});

// ✅ Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// ✅ Find user by email
userSchema.statics.findByEmail = function (email) {
  return this.findOne({ email }).select('+password');
};

// ✅ Find user by phone (for OTP Verify)
userSchema.statics.findByPhone = function (phone) {
  return this.findOne({ phone }).select('+otp +otpExpire');
};

module.exports = mongoose.model('User', userSchema);
