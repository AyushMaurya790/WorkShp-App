const { validationResult } = require('express-validator');
const Puja = require('../models/Puja');

// @desc    Get all pujas with filtering and pagination
// @route   GET /api/pujas
// @access  Public
const getAllPujas = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { isActive: true };
    
    // Add category filter if provided
    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }
    
    // Add type filter if provided
    if (req.query.type) {
      filter.type = req.query.type;
    }
    
    // Add price range filter
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = parseFloat(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = parseFloat(req.query.maxPrice);
    }

    // Add popular filter
    if (req.query.popular === 'true') {
      filter.isPopular = true;
    }

    // Build sort object
    let sort = { createdAt: -1 }; // Default sort by newest
    if (req.query.sortBy) {
      const sortField = req.query.sortBy;
      const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
      sort = { [sortField]: sortOrder };
    }

    // Execute query
    let pujas;
    try {
      pujas = await Puja.find(filter)
        .populate('createdBy', 'fullName email')
        .sort(sort)
        .skip(skip)
        .limit(limit);
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info in getAllPujas:', populateError.message);
      // If populate fails, get pujas without populate
      pujas = await Puja.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit);
    }

    const total = await Puja.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: 'Pujas retrieved successfully',
      data: {
        pujas,
        pagination: {
          currentPage: page,
          totalPages,
          totalPujas: total,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get All Pujas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching pujas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single puja by ID
// @route   GET /api/pujas/:id
// @access  Public
const getPujaById = async (req, res) => {
  try {
    let puja;
    try {
      puja = await Puja.findById(req.params.id)
        .populate('createdBy', 'fullName email role');
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info in getPujaById:', populateError.message);
      // If populate fails, get puja without populate
      puja = await Puja.findById(req.params.id);
    }

    if (!puja) {
      return res.status(404).json({
        success: false,
        message: 'Puja not found'
      });
    }

    if (!puja.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Puja is not available'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Puja retrieved successfully',
      data: { puja }
    });

  } catch (error) {
    console.error('Get Puja Error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        message: 'Puja not found'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while fetching puja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get pujas by category
// @route   GET /api/pujas/category/:category
// @access  Public
const getPujasByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    
    // Validate category
    const validCategories = ['daily', 'festival', 'season', 'special', 'all'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category. Must be one of: daily, festival, season, special, all'
      });
    }

    let filter = { isActive: true };
    if (category !== 'all') {
      filter.category = category;
    }

    let pujas;
    try {
      pujas = await Puja.find(filter)
        .populate('createdBy', 'fullName email')
        .sort({ isPopular: -1, 'rating.average': -1 });
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info in getPujasByCategory:', populateError.message);
      // If populate fails, get pujas without populate
      pujas = await Puja.find(filter)
        .sort({ isPopular: -1, 'rating.average': -1 });
    }

    res.status(200).json({
      success: true,
      message: `Pujas in ${category} category retrieved successfully`,
      data: { 
        pujas, 
        count: pujas.length,
        category: category
      }
    });

  } catch (error) {
    console.error('Get Pujas By Category Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching pujas by category',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get popular pujas
// @route   GET /api/pujas/popular
// @access  Public
const getPopularPujas = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;
    
    let pujas;
    try {
      pujas = await Puja.findPopular()
        .populate('createdBy', 'fullName email')
        .limit(limit);
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info in getPopularPujas:', populateError.message);
      // If populate fails, get pujas without populate
      pujas = await Puja.findPopular()
        .limit(limit);
    }

    // Format pujas for frontend display
    const formattedPujas = pujas.map(puja => ({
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
      rating: puja.rating,
      bestTime: puja.bestTime,
      difficulty: puja.difficulty,
      panditRequired: puja.panditRequired,
      tags: puja.tags,
      isPopular: puja.isPopular,
      createdAt: puja.createdAt
    }));

    res.status(200).json({
      success: true,
      message: 'Popular pujas retrieved successfully',
      data: { 
        pujas: formattedPujas, 
        count: formattedPujas.length,
        title: 'Popular Poojas'
      }
    });

  } catch (error) {
    console.error('Get Popular Pujas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching popular pujas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Search pujas
// @route   GET /api/pujas/search
// @access  Public
const searchPujas = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    let pujas;
    try {
      pujas = await Puja.searchPujas(q)
        .populate('createdBy', 'fullName email')
        .limit(20);
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info in searchPujas:', populateError.message);
      // If populate fails, get pujas without populate
      pujas = await Puja.searchPujas(q)
        .limit(20);
    }

    res.status(200).json({
      success: true,
      message: 'Search results retrieved successfully',
      data: { 
        pujas, 
        count: pujas.length,
        query: q
      }
    });

  } catch (error) {
    console.error('Search Pujas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while searching pujas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create new puja
// @route   POST /api/pujas
// @access  Private (Admin/Pandit)
const createPuja = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    // Add creator ID from authenticated user
    req.body.createdBy = req.user.id;

    const puja = await Puja.create(req.body);

    // Populate creator info safely
    try {
      await puja.populate('createdBy', 'fullName email');
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info:', populateError.message);
      // Continue without populating if there's an issue
    }

    res.status(201).json({
      success: true,
      message: 'Puja created successfully',
      data: { puja }
    });

  } catch (error) {
    console.error('Create Puja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating puja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update puja
// @route   PUT /api/pujas/:id
// @access  Private (Admin/Creator)
const updatePuja = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    let puja;
    try {
      puja = await Puja.findById(req.params.id).populate('createdBy', 'fullName email');
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info in updatePuja findById:', populateError.message);
      // If populate fails, get puja without populate
      puja = await Puja.findById(req.params.id);
    }

    if (!puja) {
      return res.status(404).json({
        success: false,
        message: 'Puja not found'
      });
    }

    // Check if user is the creator or admin
    // Allow admin to update any puja, or creator if createdBy exists
    // Handle both populated and non-populated createdBy fields
    let creatorId;
    if (puja.createdBy) {
      // If populated, createdBy is an object with _id property
      // If not populated, createdBy is just the ObjectId
      creatorId = puja.createdBy._id ? puja.createdBy._id.toString() : puja.createdBy.toString();
    }
    
    if (req.user.role !== 'admin' && creatorId && creatorId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this puja'
      });
    }

    // Update puja
    try {
      puja = await Puja.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true
        }
      ).populate('createdBy', 'fullName email');
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info:', populateError.message);
      // If populate fails, get the puja without populate
      puja = await Puja.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true
        }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Puja updated successfully',
      data: { puja }
    });

  } catch (error) {
    console.error('Update Puja Error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        message: 'Puja not found'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while updating puja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete puja
// @route   DELETE /api/pujas/:id
// @access  Private (Admin/Creator)
const deletePuja = async (req, res) => {
  try {
    let puja;
    try {
      puja = await Puja.findById(req.params.id).populate('createdBy', 'fullName email');
    } catch (populateError) {
      console.warn('Warning: Could not populate creator info in deletePuja findById:', populateError.message);
      // If populate fails, get puja without populate
      puja = await Puja.findById(req.params.id);
    }

    if (!puja) {
      return res.status(404).json({
        success: false,
        message: 'Puja not found'
      });
    }

    // Check if user is the creator or admin
    // Allow admin to delete any puja, or creator if createdBy exists
    // Handle both populated and non-populated createdBy fields
    let creatorId;
    if (puja.createdBy) {
      // If populated, createdBy is an object with _id property
      // If not populated, createdBy is just the ObjectId
      creatorId = puja.createdBy._id ? puja.createdBy._id.toString() : puja.createdBy.toString();
    }
    
    if (req.user.role !== 'admin' && creatorId && creatorId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this puja'
      });
    }

    // Check if permanent delete is requested
    const permanent = req.query.permanent === 'true';
    
    if (permanent) {
      // Hard delete - permanently remove from database
      await Puja.findByIdAndDelete(req.params.id);
      res.status(200).json({
        success: true,
        message: 'Puja deleted permanently from database'
      });
    } else {
      // Soft delete - just mark as inactive
      puja.isActive = false;
      await puja.save();
      res.status(200).json({
        success: true,
        message: 'Puja deleted successfully (soft delete)'
      });
    }

  } catch (error) {
    console.error('Delete Puja Error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        message: 'Puja not found'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while deleting puja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get puja categories with counts
// @route   GET /api/pujas/categories/stats
// @access  Public
const getPujaCategoriesStats = async (req, res) => {
  try {
    const categories = await Puja.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          avgRating: { $avg: '$rating.average' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Add 'all' category
    const totalCount = await Puja.countDocuments({ isActive: true });
    const categoriesWithAll = [
      {
        _id: 'all',
        count: totalCount,
        avgPrice: categories.reduce((sum, cat) => sum + (cat.avgPrice || 0), 0) / categories.length,
        avgRating: categories.reduce((sum, cat) => sum + (cat.avgRating || 0), 0) / categories.length
      },
      ...categories
    ];

    res.status(200).json({
      success: true,
      message: 'Puja categories statistics retrieved successfully',
      data: { 
        categories: categoriesWithAll,
        totalCategories: categories.length + 1
      }
    });

  } catch (error) {
    console.error('Get Puja Categories Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching category statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get popular pujas for homepage
// @route   GET /api/pujas/homepage/popular
// @access  Public
const getHomepagePopularPujas = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 4;
    
    // Get popular pujas with specific sorting for homepage
    const pujas = await Puja.find({ 
      isPopular: true, 
      isActive: true 
    })
    .sort({ 'rating.average': -1, 'rating.count': -1 })
    .limit(limit)
    .select('name description image price formattedPrice category type rating tags');

    // Format for homepage display
    const homepagePujas = pujas.map(puja => ({
      _id: puja._id,
      name: puja.name,
      description: puja.description.substring(0, 100) + '...',
      image: puja.image,
      price: puja.price,
      formattedPrice: puja.formattedPrice,
      category: puja.category,
      type: puja.type,
      rating: puja.rating,
      tags: puja.tags.slice(0, 3) // First 3 tags only
    }));

    res.status(200).json({
      success: true,
      message: 'Homepage popular pujas retrieved successfully',
      data: {
        section: {
          title: 'Popular Poojas',
          subtitle: 'Most loved and frequently booked pujas',
          showViewAll: true,
          viewAllLink: '/api/pujas/popular'
        },
        pujas: homepagePujas,
        count: homepagePujas.length
      }
    });

  } catch (error) {
    console.error('Get Homepage Popular Pujas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching homepage popular pujas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Seed sample pujas data
// @route   POST /api/pujas/seed
// @access  Private (Admin only)
const seedPujas = async (req, res) => {
  try {
    // Sample pujas data
    const samplePujas = [
      {
        name: 'MahaShivratri',
        description: 'The most sacred festival dedicated to Lord Shiva. MahaShivratri is celebrated with great devotion, fasting, and night-long vigil. This powerful puja destroys sins and grants moksha (liberation).',
        category: 'festival',
        type: 'shiva',
        price: 4500,
        currency: 'INR',
        duration: { hours: 6, minutes: 0 },
        image: 'https://images.unsplash.com/photo-1582732409954-c80a7d3b9f44?w=400',
        materials: [
          { name: 'Shiva Lingam', quantity: '1 piece', isOptional: false },
          { name: 'Bel Leaves', quantity: '108 pieces', isOptional: false },
          { name: 'White Flowers', quantity: '2 kg', isOptional: false },
          { name: 'Milk', quantity: '2 liters', isOptional: false },
          { name: 'Honey', quantity: '500ml', isOptional: false }
        ],
        benefits: [
          'Destroys sins and negative karma',
          'Grants moksha (liberation)',
          'Removes fear of death',
          'Brings spiritual awakening'
        ],
        bestTime: 'Night (Sunset to Sunrise)',
        frequency: 'yearly',
        difficulty: 'hard',
        panditRequired: true,
        tags: ['mahashivratri', 'shiva', 'festival', 'liberation', 'powerful'],
        isActive: true,
        isPopular: true,
        createdBy: req.user.id
      },
      {
        name: 'Narayan Puja',
        description: 'Sacred Narayan Puja for prosperity, peace, and divine blessings. This comprehensive puja includes all traditional rituals dedicated to Lord Vishnu (Narayan).',
        category: 'daily',
        type: 'narayan',
        price: 2100,
        currency: 'INR',
        duration: { hours: 2, minutes: 0 },
        image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400',
        materials: [
          { name: 'Incense Sticks', quantity: '21 sticks', isOptional: false },
          { name: 'Flowers (Marigold)', quantity: '1 kg', isOptional: false },
          { name: 'Pure Ghee', quantity: '100ml', isOptional: false }
        ],
        benefits: [
          'Brings peace and prosperity',
          'Removes obstacles in life',
          'Ensures divine protection'
        ],
        bestTime: 'Morning (6 AM - 9 AM)',
        frequency: 'daily',
        difficulty: 'medium',
        panditRequired: true,
        tags: ['narayan', 'vishnu', 'daily', 'prosperity', 'peace'],
        isActive: true,
        isPopular: true,
        createdBy: req.user.id
      },
      {
        name: 'Ganesh Puja',
        description: 'Auspicious Ganesh Puja to remove obstacles and bring success in all endeavors. Lord Ganesha, the remover of obstacles, blesses devotees with wisdom and prosperity.',
        category: 'festival',
        type: 'ganesh',
        price: 5100,
        currency: 'INR',
        duration: { hours: 4, minutes: 0 },
        image: 'https://images.unsplash.com/photo-1599974006687-b8b252b96e04?w=400',
        materials: [
          { name: 'Ganesh Idol', quantity: '1 piece', isOptional: false },
          { name: 'Modak (Sweets)', quantity: '21 pieces', isOptional: false },
          { name: 'Red Flowers', quantity: '1 kg', isOptional: false }
        ],
        benefits: [
          'Removes all obstacles',
          'Brings success in new ventures',
          'Enhances wisdom and knowledge'
        ],
        bestTime: 'Morning (6 AM - 11 AM)',
        frequency: 'yearly',
        difficulty: 'medium',
        panditRequired: true,
        tags: ['ganesh', 'chaturthi', 'festival', 'obstacles', 'success'],
        isActive: true,
        isPopular: true,
        createdBy: req.user.id
      },
      {
        name: 'Lakshmi Puja',
        description: 'Divine Lakshmi Puja for wealth, prosperity, and abundance. Goddess Lakshmi, the deity of wealth and fortune, blesses devotees with material and spiritual prosperity.',
        category: 'festival',
        type: 'lakshmi',
        price: 2500,
        currency: 'INR',
        duration: { hours: 2, minutes: 30 },
        image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400',
        materials: [
          { name: 'Lakshmi Idol/Picture', quantity: '1 piece', isOptional: false },
          { name: 'Lotus Flowers', quantity: '11 pieces', isOptional: false },
          { name: 'Gold Coins', quantity: '5 pieces', isOptional: false }
        ],
        benefits: [
          'Attracts wealth and prosperity',
          'Removes financial difficulties',
          'Brings good fortune in business'
        ],
        bestTime: 'Evening (6 PM - 8 PM)',
        frequency: 'weekly',
        difficulty: 'easy',
        panditRequired: false,
        tags: ['lakshmi', 'wealth', 'prosperity', 'diwali', 'fortune'],
        isActive: true,
        isPopular: true,
        createdBy: req.user.id
      }
    ];

    // Clear existing pujas (optional)
    if (req.query.clear === 'true') {
      await Puja.deleteMany({});
    }

    // Insert sample pujas
    const createdPujas = await Puja.insertMany(samplePujas);

    res.status(201).json({
      success: true,
      message: `Successfully seeded ${createdPujas.length} sample pujas`,
      data: {
        pujas: createdPujas,
        count: createdPujas.length
      }
    });

  } catch (error) {
    console.error('Seed Pujas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while seeding pujas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getAllPujas,
  getPujaById,
  getPujasByCategory,
  getPopularPujas,
  getHomepagePopularPujas,
  searchPujas,
  createPuja,
  updatePuja,
  deletePuja,
  getPujaCategoriesStats,
  seedPujas
};