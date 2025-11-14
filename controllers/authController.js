const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const twilio = require('twilio');

const { sendFCMToDevice } = require('../utils/fcmHelper');


// Initialize Twilio client
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const VERIFY_SERVICE_SID = process.env.VERIFY_SERVICE_SID;

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN } // directly use string from .env
  );
};

// Send token response
const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id);
  user.password = undefined;

  res.status(statusCode).json({
    success: true,
    message: statusCode === 201 ? 'User registered successfully' : 'Login successful',
    token,
    data: {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone, // Include phone in response
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    }
  });
};

// @desc    Send OTP to phone
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { phone } = req.body;

    // Generate and store OTP (Static for testing)
    const otp = '123456'; // Static OTP for easy testing
    const otpExpire = Date.now() + 5 * 60 * 1000; // 5 minutes expiry

    // Find or create user
    let user = await User.findOne({ phone });
    if (user) {
      // Update existing user's OTP
      user.otp = otp;
      user.otpExpire = otpExpire;
      await user.save();
    } else {
      // Create new user with OTP
      user = new User({ phone, otp, otpExpire });
      await user.save();
    }

    console.log('✅ OTP generated:', otp);
    console.log('📱 Phone:', phone);

    // Return response with static OTP
    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      otp: otp // Static OTP always 123456
    });
  } catch (error) {
    console.error('Send OTP Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { phone, otp, fcmToken } = req.body;

    const user = await User.findOne({ phone });  // ✅ FIXED
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Phone number not found'
      });
    }

    if (user.otp !== otp || user.otpExpire < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    user.otp = undefined;
    user.otpExpire = undefined;

    // ✅ Save FCM Token
    if (fcmToken) {
      user.fcmToken = fcmToken;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully'
    });

  } catch (error) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({
      success: false,
      message: 'Verification failed'
    });
  }
};


// @desc    Register user
// @route   POST /api/auth/signup
// @access  Public
const signup = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { fullName, email, phone, password, confirmPassword, role, fcmToken } = req.body;

    // Check if passwords match
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: `User already exists with this ${existingUser.email === email ? 'email' : 'phone'}`
      });
    }

    // Create user (with FCM token if provided)
    const user = await User.create({
      fullName,
      email,
      phone,
      password,
      role: role || 'user',
      fcmToken: fcmToken || null
    });

    // ✅ After user is created and before sendTokenResponse()
if (fcmToken) {
  await sendFCMToDevice(
    fcmToken,
    "Welcome to Pandit Ji!",
    `Hello ${fullName}, your account has been successfully created!`
  );
}
    sendTokenResponse(user, 201, res);
  } catch (error) {
    console.error('Signup Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password, fcmToken } = req.body;

    // ✅ Validate password is provided
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required'
      });
    }

    // ✅ FIXED - Must select password field explicitly
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // ✅ Check if user has a password set
    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: 'Please use OTP login or reset your password'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // ✅ Save FCM token
    if (fcmToken) {
      user.fcmToken = fcmToken;
      await user.save();
    }

    sendTokenResponse(user, 200, res);

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
};


// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone, // Include phone
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });
  } catch (error) {
    console.error('Get Me Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Logout user / clear cookie
// @route   POST /api/auth/logout
// @access  Private
const logout = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'User logged out successfully'
  });
};

// @desc    Get all users
// @route   GET /api/auth/users
// @access  Private (Admin only)
const getAllUsers = async (req, res) => {
  try {
    // Check if this is the /all route
    const isAllRoute = req.path === '/all' || req.path.endsWith('/all');
    
    const { role, isActive, search, page, limit, sortBy = 'createdAt', order = 'desc' } = req.query;
    
    // Build query
    const query = {};
    
    // Filter by role
    if (role) {
      query.role = role;
    }
    
    // Filter by active status
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    
    // Search by name, email, or phone
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Sort order
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortOptions = { [sortBy]: sortOrder };
    
    // For /all route, always return all users
    // For regular route, check if pagination is requested
    const usePagination = !isAllRoute && (page !== undefined || limit !== undefined);
    
    let users, total;
    
    if (usePagination) {
      // Apply pagination when requested
      const pageNum = parseInt(page) || 1;
      const limitNum = parseInt(limit) || 10;
      const skip = (pageNum - 1) * limitNum;
      
      // Execute query with pagination
      users = await User.find(query)
        .select('-password -otp -otpExpire')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum);
      
      // Get total count for pagination
      total = await User.countDocuments(query);
    } else {
      // Return all users
      users = await User.find(query)
        .select('-password -otp -otpExpire')
        .sort(sortOptions);
      
      total = users.length;
    }
    
    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        users: users.map(user => ({
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        })),
        pagination: usePagination ? {
          currentPage: parseInt(page) || 1,
          totalPages: Math.ceil(total / (parseInt(limit) || 10)),
          totalUsers: total,
          limit: parseInt(limit) || 10,
          hasNextPage: (parseInt(page) || 1) < Math.ceil(total / (parseInt(limit) || 10)),
          hasPrevPage: (parseInt(page) || 1) > 1
        } : null
      }
    });
    
  } catch (error) {
    console.error('Get All Users Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching users',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { fullName, email, phone, password, currentPassword } = req.body;

    // Find user
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if email is being updated and if it's already taken by another user
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email, _id: { $ne: req.user.id } });
      if (emailExists) {
        return res.status(409).json({
          success: false,
          message: 'Email already in use by another user'
        });
      }
    }

    // Check if phone is being updated and if it's already taken by another user
    if (phone && phone !== user.phone) {
      const phoneExists = await User.findOne({ phone, _id: { $ne: req.user.id } });
      if (phoneExists) {
        return res.status(409).json({
          success: false,
          message: 'Phone number already in use by another user'
        });
      }
    }

    // If user wants to update password, verify current password
    if (password) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to update password'
        });
      }

      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      user.password = password;
    }

    // Update other fields
    if (fullName) user.fullName = fullName;
    if (email) user.email = email;
    if (phone) user.phone = phone;

    await user.save();

    // Return updated user data
    const updatedUser = await User.findById(user._id);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: {
          id: updatedUser._id,
          fullName: updatedUser.fullName,
          email: updatedUser.email,
          phone: updatedUser.phone,
          role: updatedUser.role,
          isActive: updatedUser.isActive,
          createdAt: updatedUser.createdAt,
          updatedAt: updatedUser.updatedAt
        }
      }
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  sendOtp,
  verifyOtp,
  signup,
  login,
  getMe,
  logout,
  getAllUsers,
  updateProfile
};