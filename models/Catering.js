const mongoose = require('mongoose');

const cateringSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Catering service name is required'],
    trim: true,
  },
  category: {
    type: String,
    enum: ['Prasadam', 'Bhoj', 'Wedding', 'Birthday', 'Housewarming'],
    required: [true, 'Category is required'],
  },
  description: {
    type: String,
    required: true,
  },
  pricePerGuest: {
    type: Number,
    required: true,
  },
  image: {
    type: String,
    default: 'https://via.placeholder.com/400x250.png?text=Catering+Image',
  },
  available: {
    type: Boolean,
    default: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
  },
}, { timestamps: true });

module.exports = mongoose.model('Catering', cateringSchema);
