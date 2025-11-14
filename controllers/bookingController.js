const { validationResult } = require('express-validator');
const Booking = require('../models/Booking');
const Puja = require('../models/Puja');
const Pandit = require('../models/Pandit');
const  Samagri = require('../models/Samagri');
const Catering = require('../models/Catering');
const Decoration = require('../models/Decoration');
const Venue = require('../models/Venue');
const PopularPooja = require('../models/PopularPooja');

// @desc    Get puja booking details (for the booking page)
// @route   GET /api/bookings/puja/:pujaId
// @access  Public
const getPujaBookingDetails = async (req, res) => {
  try {
    const { pujaId } = req.params;
    const { city, date } = req.query;

    // Get puja details
    const puja = await Puja.findById(pujaId);
    if (!puja || !puja.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Puja not found or not available'
      });
    }

    // Get available pandits
    let availablePandits = [];
    if (city) {
      availablePandits = await Pandit.findAvailable(city, puja.category);
    } else {
      availablePandits = await Pandit.findTopRated(10);
    }

    // Format pandits with pricing
    const formattedPandits = availablePandits.map(pandit => ({
      _id: pandit._id,
      displayName: pandit.displayName,
      user: pandit.user,
      experience: pandit.experience,
      languages: pandit.languages,
      location: pandit.location,
      baseCharge: pandit.pricing.baseCharge,
      formattedBaseCharge: pandit.formattedBaseCharge,
      travelCharge: pandit.pricing.travelCharge,
      rating: pandit.rating,
      completedBookings: pandit.completedBookings,
      profileImage: pandit.profileImage,
      isVerified: pandit.isVerified
    }));

    res.status(200).json({
      success: true,
      message: 'Puja booking details retrieved successfully',
      data: {
        puja: {
          _id: puja._id,
          name: puja.name,
          description: puja.description,
          category: puja.category,
          type: puja.type,
          price: puja.price,
          formattedPrice: puja.formattedPrice,
          duration: puja.duration,
          formattedDuration: puja.formattedDuration,
          image: puja.image,
          images: puja.images,
          benefits: puja.benefits,
          procedures: puja.procedures,
          bestTime: puja.bestTime
        },
        pandits: formattedPandits,
        searchFilters: {
          city: city || null,
          date: date || null
        }
      }
    });

  } catch (error) {
    console.error('Get Puja Booking Details Error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        message: 'Invalid puja ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while fetching booking details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Calculate booking total
// @route   POST /api/bookings/calculate
// @access  Public
const calculateBookingTotal = async (req, res) => {
  try {
    const { pujaId, panditId, location } = req.body;

    // Get puja details
    const puja = await Puja.findById(pujaId);
    if (!puja) {
      return res.status(404).json({
        success: false,
        message: 'Puja not found'
      });
    }

    // Get pandit details
    const pandit = await Pandit.findById(panditId);
    if (!pandit) {
      return res.status(404).json({
        success: false,
        message: 'Pandit not found'
      });
    }

    // Calculate travel charges (if home service)
    let travelCharges = 0;
    if (location && location.type === 'home') {
      travelCharges = pandit.pricing.travelCharge || 0;
    }

    // Calculate totals
    const pujaCharges = puja.price;
    const additionalCharges = 0; // Can be added based on business logic
    const discount = 0; // Can be applied based on coupons/offers
    
    const totalAmount = pujaCharges + travelCharges + additionalCharges - discount;

    res.status(200).json({
      success: true,
      message: 'Booking total calculated successfully',
      data: {
        calculation: {
          pujaCharges,
          travelCharges,
          additionalCharges,
          discount,
          totalAmount,
          currency: 'INR'
        },
        breakdown: {
          puja: {
            name: puja.name,
            price: pujaCharges,
            formattedPrice: `₹${pujaCharges}`
          },
          pandit: {
            displayName: pandit.displayName,
            baseCharge: pandit.pricing.baseCharge,
            travelCharge: travelCharges
          },
          formattedTotal: `₹${totalAmount}`
        }
      }
    });

  } catch (error) {
    console.error('Calculate Booking Total Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while calculating total',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Public (now using userId from request body)
const createBooking = async (req, res) => {
  try {
    // Log the processed request body for debugging
    console.log('Processed Request Body:', JSON.stringify(req.body, null, 2));
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation Errors:', errors.array());
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    console.log('✅ Validation passed, proceeding with booking creation...');

    const {
      userId, // Now required in request body
      pujaId,
      panditId, // Now optional
      bookingDetails,
      specialInstructions,
      contactDetails
    } = req.body;

    // Verify user exists
    const User = require('../models/User');
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify puja exists
    console.log('🔍 Looking for puja with ID:', pujaId);
    const puja = await Puja.findById(pujaId);
    console.log('📋 Found puja:', puja ? 'YES' : 'NO');
    if (!puja || !puja.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Puja not found or not available'
      });
    }

    let selectedPandit;

    // If panditId is provided, verify it
    if (panditId) {
      console.log('🔍 Looking for specified pandit with ID:', panditId);
      selectedPandit = await Pandit.findById(panditId);
      console.log('👨‍💼 Found specified pandit:', selectedPandit ? 'YES' : 'NO');
      
      if (!selectedPandit || !selectedPandit.isActive || !selectedPandit.availability.isAvailable) {
        return res.status(404).json({
          success: false,
          message: 'Specified pandit not found or not available'
        });
      }
    } else {
      // Auto-assign a pandit based on location and puja category
      console.log('🔍 Auto-assigning pandit based on location and puja category...');
      const city = bookingDetails.location.address.city;
      
      // Find available pandits in the city for this puja category
      const availablePandits = await Pandit.findAvailable(city, puja.category);
      
      if (!availablePandits || availablePandits.length === 0) {
        // If no pandits in city, try to find top-rated pandits
        const topPandits = await Pandit.findTopRated(5);
        if (topPandits && topPandits.length > 0) {
          selectedPandit = topPandits[0];
          console.log('👨‍💼 Assigned top-rated pandit:', selectedPandit.displayName);
        } else {
          return res.status(400).json({
            success: false,
            message: 'No pandit available for this booking. Please try again later or specify a pandit.'
          });
        }
      } else {
        // Select the highest-rated available pandit
        selectedPandit = availablePandits[0];
        console.log('👨‍💼 Auto-assigned pandit:', selectedPandit.displayName);
      }
    }

    // Check if pandit is available on the requested date/time
    const requestedDate = new Date(bookingDetails.date);
    const existingBooking = await Booking.findOne({
      pandit: selectedPandit._id,
      'bookingDetails.date': {
        $gte: new Date(requestedDate.setHours(0, 0, 0, 0)),
        $lt: new Date(requestedDate.setHours(23, 59, 59, 999))
      },
      'bookingDetails.time': bookingDetails.time,
      status: { $in: ['pending', 'confirmed', 'in-progress'] }
    });

    if (existingBooking) {
      return res.status(400).json({
        success: false,
        message: 'Pandit is not available at the requested date and time'
      });
    }

    // Calculate pricing
    const pujaCharges = puja.price;
    const travelCharges = (bookingDetails.location.type === 'home') ? (selectedPandit.pricing.travelCharge || 0) : 0;
    const additionalCharges = 0;
    const discount = 0;
    const totalAmount = pujaCharges + travelCharges + additionalCharges - discount;

    // Create booking
    const booking = await Booking.create({
      user: userId, // Use userId from request body
      puja: pujaId,
      pandit: selectedPandit._id,
      bookingDetails: {
        ...bookingDetails,
        duration: puja.duration
      },
      pricing: {
        pujaCharges,
        travelCharges,
        additionalCharges,
        discount,
        totalAmount,
        currency: 'INR'
      },
      specialInstructions,
      contactDetails,
      status: 'pending'
    });

    // Populate the created booking
    await booking.populate([
      { path: 'puja', select: 'name category type image price' },
      { path: 'pandit', select: 'displayName rating user', populate: { path: 'user', select: 'fullName email' } },
      { path: 'user', select: 'fullName email' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: {
        booking,
        referenceNumber: booking.referenceNumber,
        nextSteps: [
          'Complete payment to confirm booking',
          'You will receive confirmation details via email/SMS',
          'Pandit will contact you 1 day before the scheduled date'
        ]
      }
    });

  } catch (error) {
    console.error('Create Booking Error:', error);
    console.error('Request Body:', req.body);
    console.error('Error Stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Server error while creating booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// @desc    Get user bookings
// @route   GET /api/bookings/my-bookings
// @access  Private
const getUserBookings = async (req, res) => {
  try {
    const { status } = req.query;

    // Get all bookings for the user without pagination
    const bookings = await Booking.findByUser(req.user.id, status);

    res.status(200).json({
      success: true,
      message: 'User bookings retrieved successfully',
      data: {
        bookings,
        pagination: null // No pagination since we're returning all bookings
      }
    });

  } catch (error) {
    console.error('Get User Bookings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single booking details
// @route   GET /api/bookings/:id
// @access  Private (Only booking owner can access)
const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('puja')
      .populate('pandit')
      .populate('user', 'fullName email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // STRICT CHECK: Only the user who created this booking can access it
    // (unless they're admin or the assigned pandit)
    const isBookingOwner = booking.user._id.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    const isAssignedPandit = booking.pandit && booking.pandit.user && booking.pandit.user.toString() === req.user.id;

    if (!isBookingOwner && !isAdmin && !isAssignedPandit) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own bookings.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Booking details retrieved successfully',
      data: { booking }
    });

  } catch (error) {
    console.error('Get Booking Error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while fetching booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};


// @route   POST /api/bookings/seed
// @access  Private (Admin only)
const seedBookingData = async (req, res) => {
  try {
    const Pandit = require('../models/Pandit');
    const User = require('../models/User');

    // Clear existing data if requested
    if (req.query.clear === 'true') {
      await Pandit.deleteMany({});
    }

    // Create pandit users and profiles
    const panditUsers = [];
    
    // Create Pandit Sharma
    let panditSharma = await User.findOne({ email: 'pandit.sharma@panditji.com' });
    if (!panditSharma) {
      panditSharma = await User.create({
        fullName: 'Pandit Sharma',
        email: 'pandit.sharma@panditji.com',
        password: 'Pandit123',
        role: 'pandit'
      });
    }

    // Create Pandit Verma
    let panditVerma = await User.findOne({ email: 'pandit.verma@panditji.com' });
    if (!panditVerma) {
      panditVerma = await User.create({
        fullName: 'Pandit Verma',
        email: 'pandit.verma@panditji.com',
        password: 'Pandit123',
        role: 'pandit'
      });
    }

    // Create Pandit profiles
    const panditProfiles = [
      {
        user: panditSharma._id,
        displayName: 'Pandit Sharma',
        experience: {
          years: 15,
          description: 'Experienced in all types of Hindu rituals and ceremonies.'
        },
        languages: ['Hindi', 'English', 'Sanskrit'],
        location: {
          city: 'Delhi',
          state: 'Delhi',
          serviceAreas: ['Delhi NCR', 'Gurgaon', 'Noida']
        },
        pricing: {
          baseCharge: 2000,
          travelCharge: 500
        },
        rating: {
          average: 4.8,
          count: 247
        },
        specialization: ['wedding', 'festivals', 'daily-puja'],
        isVerified: true,
        isActive: true
      },
      {
        user: panditVerma._id,
        displayName: 'Pandit Verma',
        experience: {
          years: 22,
          description: 'Senior pandit with expertise in complex rituals and astrology.'
        },
        languages: ['Hindi', 'English', 'Sanskrit', 'Bengali'],
        location: {
          city: 'Mumbai',
          state: 'Maharashtra',
          serviceAreas: ['Mumbai', 'Navi Mumbai', 'Thane']
        },
        pricing: {
          baseCharge: 2500,
          travelCharge: 700
        },
        rating: {
          average: 4.9,
          count: 189
        },
        specialization: ['grih-pravesh', 'festivals', 'special-occasions'],
        isVerified: true,
        isActive: true
      }
    ];

    const createdPandits = await Pandit.insertMany(panditProfiles);

    res.status(201).json({
      success: true,
      message: 'Successfully seeded booking data',
      data: {
        pandits: {
          count: createdPandits.length,
          profiles: createdPandits
        }
      }
    });

  } catch (error) {
    console.error('Seed Booking Data Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while seeding booking data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all bookings (Admin only)
// @route   GET /api/bookings
// @access  Private (Admin only)
const getAllBookings = async (req, res) => {
  try {
    const { 
      status, 
      userId, 
      panditId, 
      pujaId,
      city,
      dateFrom,
      dateTo,
      search,
      page = 1, 
      limit = 10,
      sortBy = 'createdAt',
      order = 'desc'
    } = req.query;

    // Build query
    const query = {};

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by user
    if (userId) {
      query.user = userId;
    }

    // Filter by pandit
    if (panditId) {
      query.pandit = panditId;
    }

    // Filter by puja
    if (pujaId) {
      query.puja = pujaId;
    }

    // Filter by city
    if (city) {
      query['bookingDetails.location.address.city'] = { $regex: city, $options: 'i' };
    }

    // Filter by date range
    if (dateFrom || dateTo) {
      query['bookingDetails.date'] = {};
      if (dateFrom) {
        query['bookingDetails.date'].$gte = new Date(dateFrom);
      }
      if (dateTo) {
        query['bookingDetails.date'].$lte = new Date(dateTo);
      }
    }

    // Search in reference number or special instructions
    if (search) {
      query.$or = [
        { specialInstructions: { $regex: search, $options: 'i' } },
        { 'contactDetails.phone': { $regex: search, $options: 'i' } },
        { 'contactDetails.email': { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Sort order
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortOptions = { [sortBy]: sortOrder };

    // Execute query with population
    const bookings = await Booking.find(query)
      .populate('user', 'fullName email phone')
      .populate('puja', 'name category type image price')
      .populate('pandit', 'displayName rating location')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const total = await Booking.countDocuments(query);

    // Format bookings
    const formattedBookings = bookings.map(booking => ({
      id: booking._id,
      referenceNumber: booking.referenceNumber,
      user: booking.user ? {
        id: booking.user._id,
        fullName: booking.user.fullName,
        email: booking.user.email,
        phone: booking.user.phone
      } : null,
      puja: booking.puja ? {
        id: booking.puja._id,
        name: booking.puja.name,
        category: booking.puja.category,
        price: booking.puja.price
      } : null,
      pandit: booking.pandit ? {
        id: booking.pandit._id,
        displayName: booking.pandit.displayName,
        rating: booking.pandit.rating,
        location: booking.pandit.location
      } : null,
      bookingDetails: {
        date: booking.bookingDetails.date,
        time: booking.bookingDetails.time,
        location: booking.bookingDetails.location,
        duration: booking.bookingDetails.duration
      },
      pricing: booking.pricing,
      payment: booking.payment,
      status: booking.status,
      specialInstructions: booking.specialInstructions,
      contactDetails: booking.contactDetails,
      timeline: booking.timeline,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt
    }));

    res.status(200).json({
      success: true,
      message: 'Bookings retrieved successfully',
      data: {
        bookings: formattedBookings,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalBookings: total,
          limit: parseInt(limit),
          hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
          hasPrevPage: parseInt(page) > 1
        },
        filters: {
          status,
          userId,
          panditId,
          pujaId,
          city,
          dateFrom,
          dateTo,
          search
        }
      }
    });

  } catch (error) {
    console.error('Get All Bookings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create flexible booking for ANY product type
// @route   POST /api/bookings/flexible
// @access  Public/Private
const createFlexibleBooking = async (req, res) => {
  try {
    const {
      userId,
      productType,
      productId,
      bookingDetails,
      contactDetails,
      specialInstructions,
      pricing
    } = req.body;

    // Validate required fields
    if (!userId || !productType || !productId) {
      return res.status(400).json({
        success: false,
        message: 'User ID, product type, and product ID are required'
      });
    }

    // Verify user exists
    const User = require('../models/User');
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Product model mapping
    const productModelMap = {
      'puja': 'Puja',
      'service': 'Service',
      'catering': 'Catering',
      'venue': 'Venue',
      'decoration': 'Decoration',
      'samagri': 'Samagri',
      'special-ritual': 'SpecialRitual',
      'popular-pooja': 'PopularPooja'
    };

    const productModel = productModelMap[productType.toLowerCase()];
    if (!productModel) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product type'
      });
    }

    // Verify product exists
    const ProductModel = require(`../models/${productModel}`);
    const product = await ProductModel.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `${productType} not found`
      });
    }

    // Check if product is available
    if (product.available === false || product.isActive === false) {
      return res.status(400).json({
        success: false,
        message: `${productType} is not available for booking`
      });
    }

    // Ensure bookingDetails has all required fields with defaults
    const defaultBookingDetails = {
      date: new Date(),
      time: '10:00 AM',
      duration: { 
        hours: 2, 
        minutes: 0 
      },
      location: {
        type: 'home',
        address: {
          street: '',
          city: 'Not Specified',
          state: 'Not Specified',
          pincode: '000000',
          landmark: ''
        }
      }
    };

    // Safely merge provided bookingDetails with defaults
    const finalBookingDetails = {
      date: (bookingDetails && bookingDetails.date) ? bookingDetails.date : defaultBookingDetails.date,
      time: (bookingDetails && bookingDetails.time) ? bookingDetails.time : defaultBookingDetails.time,
      duration: {
        hours: (bookingDetails && bookingDetails.duration && bookingDetails.duration.hours !== undefined) 
          ? bookingDetails.duration.hours 
          : defaultBookingDetails.duration.hours,
        minutes: (bookingDetails && bookingDetails.duration && bookingDetails.duration.minutes !== undefined) 
          ? bookingDetails.duration.minutes 
          : defaultBookingDetails.duration.minutes
      },
      location: {
        type: (bookingDetails && bookingDetails.location && bookingDetails.location.type) 
          ? bookingDetails.location.type 
          : defaultBookingDetails.location.type,
        address: {
          street: (bookingDetails && bookingDetails.location && bookingDetails.location.address && bookingDetails.location.address.street) 
            ? bookingDetails.location.address.street 
            : defaultBookingDetails.location.address.street,
          city: (bookingDetails && bookingDetails.location && bookingDetails.location.address && bookingDetails.location.address.city) 
            ? bookingDetails.location.address.city 
            : defaultBookingDetails.location.address.city,
          state: (bookingDetails && bookingDetails.location && bookingDetails.location.address && bookingDetails.location.address.state) 
            ? bookingDetails.location.address.state 
            : defaultBookingDetails.location.address.state,
          pincode: (bookingDetails && bookingDetails.location && bookingDetails.location.address && bookingDetails.location.address.pincode) 
            ? bookingDetails.location.address.pincode 
            : defaultBookingDetails.location.address.pincode,
          landmark: (bookingDetails && bookingDetails.location && bookingDetails.location.address && bookingDetails.location.address.landmark) 
            ? bookingDetails.location.address.landmark 
            : defaultBookingDetails.location.address.landmark
        }
      }
    };

    // Ensure contactDetails has required phone
    const finalContactDetails = {
      phone: (contactDetails && contactDetails.phone) ? contactDetails.phone : (user.phone || '0000000000'),
      alternatePhone: (contactDetails && contactDetails.alternatePhone) ? contactDetails.alternatePhone : '',
      email: (contactDetails && contactDetails.email) ? contactDetails.email : user.email
    };

    // Calculate pricing
    const basePrice = product.price || product.pricePerGuest || product.pricePerDay || 0;
    const finalPricing = {
      pujaCharges: (pricing && pricing.pujaCharges !== undefined) ? pricing.pujaCharges : basePrice,
      samagriCharges: (pricing && pricing.samagriCharges) ? pricing.samagriCharges : 0,
      travelCharges: (pricing && pricing.travelCharges) ? pricing.travelCharges : 0,
      additionalCharges: (pricing && pricing.additionalCharges) ? pricing.additionalCharges : 0,
      discount: (pricing && pricing.discount) ? pricing.discount : 0,
      totalAmount: (pricing && pricing.totalAmount !== undefined) ? pricing.totalAmount : basePrice,
      currency: (pricing && pricing.currency) ? pricing.currency : (product.currency || 'INR')
    };

    // Create booking data
    const bookingData = {
      user: userId,
      productType: productType.toLowerCase(),
      productId: productId,
      productModel: productModel,
      bookingDetails: finalBookingDetails,
      contactDetails: finalContactDetails,
      specialInstructions: specialInstructions || '',
      pricing: finalPricing,
      status: 'pending',
      payment: {
        status: 'pending',
        method: 'pending'
      },
      timeline: {
        bookedAt: new Date()
      }
    };

    // Log booking data for debugging
    console.log('📋 Creating booking with data:', JSON.stringify(bookingData, null, 2));

    // Create booking
    const booking = await Booking.create(bookingData);

    // Populate product details
    await booking.populate('productId');
    await booking.populate('user', 'fullName email phone');

    res.status(201).json({
      success: true,
      message: `${productType} booked successfully`,
      data: {
        booking,
        referenceNumber: booking.referenceNumber,
        product: product
      }
    });

  } catch (error) {
    console.error('Create Flexible Booking Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get user's bookings for any product type
// @route   GET /api/bookings/flexible/my-bookings
// @access  Private
const getFlexibleUserBookings = async (req, res) => {
  try {
    const userId = req.query.userId || req.user?._id;
    const { productType, status } = req.query;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Build query
    const query = { user: userId };
    if (productType) query.productType = productType.toLowerCase();
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate('user', 'fullName email phone')
      .populate('productId')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Bookings retrieved successfully',
      count: bookings.length,
      data: bookings
    });

  } catch (error) {
    console.error('Get Flexible User Bookings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getPujaBookingDetails,
  calculateBookingTotal,
  createBooking,
  getUserBookings,
  getBookingById,
  seedBookingData,
  getAllBookings,
  createFlexibleBooking,
  getFlexibleUserBookings
};