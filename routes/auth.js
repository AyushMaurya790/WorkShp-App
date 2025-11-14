const express = require('express');
const router = express.Router();
const {
  sendOtp,
  verifyOtp,
  signup,
  login,
  getMe,
  logout,
  getAllUsers,
  updateProfile
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const { validateSendOtp, validateVerifyOtp, validateSignup, validateLogin, validateUpdateProfile } = require('../middleware/validation');

// @route   POST /api/auth/send-otp
// @desc    Send OTP to phone
// @access  Public
router.post('/send-otp', validateSendOtp, sendOtp);

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP
// @access  Public
router.post('/verify-otp', validateVerifyOtp, verifyOtp);

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', validateSignup, signup);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', validateLogin, login);

// @route   GET /api/auth/me
// @desc    Get current logged in user
// @access  Private
router.get('/me', protect, getMe);

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', protect, logout);

// @route   GET /api/auth/users/all
// @desc    Get all users without pagination
// @access  Private (Admin only)
router.get('/users/all', protect, authorize('admin'), getAllUsers);

// @route   GET /api/auth/users
// @desc    Get all users (with filtering, search, and pagination)
// @access  Private (Admin only)
router.get('/users', protect, authorize('admin'), getAllUsers);

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, validateUpdateProfile, updateProfile);

module.exports = router;