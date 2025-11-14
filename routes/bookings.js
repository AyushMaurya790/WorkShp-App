  const express = require('express');
  const router = express.Router();
  const {
    getPujaBookingDetails,
    calculateBookingTotal,
    createBooking,
    getUserBookings,
    getBookingById,
    seedBookingData,
    getAllBookings,
    createFlexibleBooking,
    getFlexibleUserBookings
  } = require('../controllers/bookingController');
  const { protect, authorize } = require('../middleware/auth');
  const { validateCreateBooking } = require('../middleware/validation');
  const { parseFormData } = require('../middleware/upload');
  const { preprocessFormData } = require('../middleware/preprocessor');

  // @route   GET /api/bookings/puja/:pujaId
  // @desc    Get puja booking details (samagri, pandits, etc.)
  // @access  Public
  router.get('/puja/:pujaId', getPujaBookingDetails);

  // @route   POST /api/bookings/calculate
  // @desc    Calculate booking total amount
  // @access  Public
  router.post('/calculate', calculateBookingTotal);

  // @route   GET /api/bookings/all
  // @desc    Get all bookings with filtering and pagination (Admin only)
  // @access  Private (Admin only)
  router.get('/all', protect, authorize('admin'), getAllBookings);

  // @route   GET /api/bookings/my-bookings
  // @desc    Get current user's bookings
  // @access  Private
  router.get('/my-bookings', protect, getUserBookings);

  // ✅ NEW: Flexible booking for ANY product type
  // @route   GET /api/bookings/flexible/my-bookings
  // @desc    Get user's bookings for any product type
  // @access  Public (with userId in query)
  router.get('/flexible/my-bookings', getFlexibleUserBookings);

  // @route   POST /api/bookings/flexible
  // @desc    Create booking for any product (Puja, Service, Catering, Venue, etc.)
  // @access  Public
  router.post('/flexible', createFlexibleBooking);

  // @route   GET /api/bookings/:id
  // @desc    Get single booking by ID
  // @access  Private
  router.get('/:id', protect, getBookingById);

  // @route   POST /api/bookings
  // @desc    Create a new booking
  // @access  Public (now using userId in request body)
  router.post('/', validateCreateBooking, createBooking);

  // @route   POST /api/bookings/debug
  // @desc    Debug form data processing
  // @access  Public (for testing)
  router.post('/debug', parseFormData, preprocessFormData, (req, res) => {
    res.json({
      success: true,
      message: 'Debug endpoint',
      data: {
        originalBody: req.body,
        bodyString: JSON.stringify(req.body, null, 2)
      }
    });
  });

  // @route   POST /api/bookings/seed
  // @desc    Seed samagri and pandits data
  // @access  Private (Admin only)
  router.post('/seed', protect, authorize('admin'), seedBookingData);

  module.exports = router;