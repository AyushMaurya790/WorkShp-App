const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Not required for admin-created plans
  },
  planName: {
    type: String,
    required: true
    // Removed enum to allow any plan name
  },
  price: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    required: false
  },
  duration: {
    type: String,
    default: '1 month'
  },
  paymentMethod: {
    type: String,
    enum: ['UPI', 'Card', 'card', 'Wallet', 'Net Banking', 'Credit Card', 'Debit Card'],
    required: false // Not required for admin-created plans
  },
  status: {
    type: String,
    enum: ['Active', 'Expired', 'Cancelled'],
    default: 'Active'
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  }
}, { timestamps: true });

subscriptionSchema.pre('save', function (next) {
  // Automatically calculate end date = +30 days
  const end = new Date(this.startDate);
  end.setDate(end.getDate() + 30);
  this.endDate = end;
  next();
});

module.exports = mongoose.model('Subscription', subscriptionSchema);
