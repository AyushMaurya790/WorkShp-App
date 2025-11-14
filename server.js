const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { initializeFirebase } = require('./config/firebase');

// Load environment variables
dotenv.config();

const app = express();

// ✅ Initialize Firebase for FCM
initializeFirebase();

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false }));

// CORS middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

// Connect to database
connectDB();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/services', require('./routes/services'));
app.use('/api/pujas', require('./routes/pujas'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/popular-poojas', require('./routes/popularPoojas'));
app.use('/api/decorations', require('./routes/decorationRoutes'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/pandit', require('./routes/pandit'));
app.use('/api/vendor', require('./routes/vendorRoutes'));  
app.use('/api/venues', require('./routes/venueRoutes'));
app.use('/api/catering', require('./routes/cateringRoutes'));
app.use('/api/videos', require('./routes/videoRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/call', require('./routes/callRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/samagri', require('./routes/samagriRoutes'));
app.use('/api/spiritual-highlights', require('./routes/spiritualHighlightRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/subscriptions', require('./routes/subscriptionRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/special-rituals', require('./routes/specialRitualRoutes'));

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running successfully',
    timestamp: new Date().toISOString()
  });
});

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Pandit Ji Backend API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      services: '/api/services',
      pujas: '/api/pujas',
      bookings: '/api/bookings',
      popularPoojas: '/api/popular-poojas',
      decorations: '/api/decorations',
      payments: '/api/payments',
      pandit: '/api/pandit',
      health: '/health',
      vendor: '/api/vendor',
      venues: '/api/venues',
      catering: '/api/catering',
      videos: '/api/videos',
      reports: '/api/reports',
      call: '/api/call',
      chat: '/api/chat',
      samagri: '/api/samagri',
      spiritualHighlights: '/api/spiritual-highlights',
      notifications: '/api/notifications',
      subscriptions: '/api/subscriptions',
      cart: '/api/cart',
      specialRituals: '/api/special-rituals'
    }
  });
});

// Handle undefined routes - 404 middleware (should be last)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  let error = { ...err };
  error.message = err.message;

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = { message, statusCode: 404 };
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = { message, statusCode: 400 };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message);
    error = { message, statusCode: 400 };
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Server Error'
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// ✅ Initialize Socket.IO for real-time chat
const { initSocket } = require('./socket/socketHandler');
initSocket(server);
console.log('🔌 Socket.IO initialized for real-time communication');