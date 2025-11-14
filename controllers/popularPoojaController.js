const { validationResult } = require('express-validator');
const PopularPooja = require('../models/PopularPooja');
const Puja = require('../models/Puja');

// @desc    Get all popular poojas
// @route   GET /api/popular-poojas
// @access  Public
const getPopularPoojas = async (req, res) => {
  try {
    const {
      category,
      featured,
      limit = 20,
      page = 1,
      sort = 'popular',
      search
    } = req.query;

    const skip = (page - 1) * limit;
    let query = { isActive: true };
    let sortOptions = {};

    // Apply filters
    if (category) {
      query.category = category;
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Apply sorting
    switch (sort) {
      case 'popular':
        sortOptions = { popularityScore: -1, bookingCount: -1 };
        break;
      case 'rating':
        sortOptions = { 'rating.average': -1, 'rating.count': -1 };
        break;
      case 'price-low':
        sortOptions = { 'price.min': 1 };
        break;
      case 'price-high':
        sortOptions = { 'price.min': -1 };
        break;
      case 'newest':
        sortOptions = { createdAt: -1 };
        break;
      case 'alphabetical':
        sortOptions = { title: 1 };
        break;
      default:
        sortOptions = { displayOrder: 1, popularityScore: -1 };
    }

    const popularPoojas = await PopularPooja.find(query)
      .populate('relatedPuja', 'name category type image price duration')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await PopularPooja.countDocuments(query);

    // Get categories for filter options
    const categories = await PopularPooja.distinct('category', { isActive: true });

    res.status(200).json({
      success: true,
      message: 'Popular poojas retrieved successfully',
      data: {
        popularPoojas,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          hasNext: page * limit < total,
          hasPrev: page > 1
        },
        filters: {
          categories,
          totalCount: total
        }
      }
    });

  } catch (error) {
    console.error('Get Popular Poojas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving popular poojas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single popular pooja by ID
// @route   GET /api/popular-poojas/:id
// @access  Public
const getPopularPoojaById = async (req, res) => {
  try {
    const popularPooja = await PopularPooja.findById(req.params.id)
      .populate('relatedPuja', 'name category type image price duration materials procedure benefits');

    if (!popularPooja || !popularPooja.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Popular pooja not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Popular pooja retrieved successfully',
      data: { popularPooja }
    });

  } catch (error) {
    console.error('Get Popular Pooja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create new popular pooja
// @route   POST /api/popular-poojas
// @access  Private (Admin only)
const createPopularPooja = async (req, res) => {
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

    const {
      title,
      description,
      image,
      category,
      relatedPuja,
      benefits,
      occasion,
      duration,
      price,
      tags,
      isFeatured,
      displayOrder,
      availability
    } = req.body;

    // Check if related puja exists (if provided)
    if (relatedPuja) {
      const puja = await Puja.findById(relatedPuja);
      if (!puja) {
        return res.status(404).json({
          success: false,
          message: 'Related puja not found'
        });
      }
    }

    // Check if title already exists
    const existingPooja = await PopularPooja.findOne({ 
      title: { $regex: new RegExp(`^${title}$`, 'i') },
      isActive: true 
    });

    if (existingPooja) {
      return res.status(400).json({
        success: false,
        message: 'Popular pooja with this title already exists'
      });
    }

    const popularPooja = await PopularPooja.create({
      title,
      description,
      image,
      category,
      relatedPuja,
      benefits,
      occasion,
      duration,
      price,
      tags,
      isFeatured: isFeatured || false,
      displayOrder: displayOrder || 0,
      availability
    });

    // Populate the created pooja
    await popularPooja.populate('relatedPuja', 'name category type image price');

    res.status(201).json({
      success: true,
      message: 'Popular pooja created successfully',
      data: { popularPooja }
    });

  } catch (error) {
    console.error('Create Popular Pooja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update popular pooja
// @route   PUT /api/popular-poojas/:id
// @access  Private (Admin only)
const updatePopularPooja = async (req, res) => {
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

    const popularPooja = await PopularPooja.findById(req.params.id);
    if (!popularPooja) {
      return res.status(404).json({
        success: false,
        message: 'Popular pooja not found'
      });
    }

    const {
      title,
      description,
      image,
      category,
      relatedPuja,
      benefits,
      occasion,
      duration,
      price,
      tags,
      isFeatured,
      displayOrder,
      isActive,
      availability
    } = req.body;

    // Check if related puja exists (if provided)
    if (relatedPuja && relatedPuja !== popularPooja.relatedPuja?.toString()) {
      const puja = await Puja.findById(relatedPuja);
      if (!puja) {
        return res.status(404).json({
          success: false,
          message: 'Related puja not found'
        });
      }
    }

    // Check if title already exists (if changed)
    if (title && title !== popularPooja.title) {
      const existingPooja = await PopularPooja.findOne({ 
        title: { $regex: new RegExp(`^${title}$`, 'i') },
        _id: { $ne: req.params.id },
        isActive: true 
      });

      if (existingPooja) {
        return res.status(400).json({
          success: false,
          message: 'Popular pooja with this title already exists'
        });
      }
    }

    // Update fields
    const updateFields = {
      ...(title && { title }),
      ...(description && { description }),
      ...(image && { image }),
      ...(category && { category }),
      ...(relatedPuja !== undefined && { relatedPuja }),
      ...(benefits && { benefits }),
      ...(occasion && { occasion }),
      ...(duration && { duration }),
      ...(price && { price }),
      ...(tags && { tags }),
      ...(isFeatured !== undefined && { isFeatured }),
      ...(displayOrder !== undefined && { displayOrder }),
      ...(isActive !== undefined && { isActive }),
      ...(availability && { availability })
    };

    const updatedPopularPooja = await PopularPooja.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).populate('relatedPuja', 'name category type image price');

    res.status(200).json({
      success: true,
      message: 'Popular pooja updated successfully',
      data: { popularPooja: updatedPopularPooja }
    });

  } catch (error) {
    console.error('Update Popular Pooja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete popular pooja (soft or hard delete)
// @route   DELETE /api/popular-poojas/:id?permanent=true
// @access  Private (Admin only)
const deletePopularPooja = async (req, res) => {
  try {
    const { permanent } = req.query; // Check if permanent delete is requested
    
    const popularPooja = await PopularPooja.findById(req.params.id);
    if (!popularPooja) {
      return res.status(404).json({
        success: false,
        message: 'Popular pooja not found'
      });
    }

    if (permanent === 'true') {
      // Hard delete - permanently remove from database
      await PopularPooja.findByIdAndDelete(req.params.id);
      
      res.status(200).json({
        success: true,
        message: 'Popular pooja permanently deleted from database'
      });
    } else {
      // Soft delete - set isActive to false (default behavior)
      popularPooja.isActive = false;
      await popularPooja.save();
      
      res.status(200).json({
        success: true,
        message: 'Popular pooja deleted successfully (can be restored)',
        data: { canRestore: true, id: popularPooja._id }
      });
    }

  } catch (error) {
    console.error('Delete Popular Pooja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Restore deleted popular pooja
// @route   PATCH /api/popular-poojas/:id/restore
// @access  Private (Admin only)
const restorePopularPooja = async (req, res) => {
  try {
    const popularPooja = await PopularPooja.findById(req.params.id);
    if (!popularPooja) {
      return res.status(404).json({
        success: false,
        message: 'Popular pooja not found'
      });
    }

    if (popularPooja.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Popular pooja is already active'
      });
    }

    // Restore by setting isActive to true
    popularPooja.isActive = true;
    await popularPooja.save();

    res.status(200).json({
      success: true,
      message: 'Popular pooja restored successfully',
      data: { popularPooja }
    });

  } catch (error) {
    console.error('Restore Popular Pooja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while restoring popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get featured popular poojas for homepage
// @route   GET /api/popular-poojas/featured
// @access  Public
const getFeaturedPopularPoojas = async (req, res) => {
  try {
    const { limit = 6 } = req.query;

    const featuredPoojas = await PopularPooja.findFeatured()
      .populate('relatedPuja', 'name category type image price')
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      message: 'Featured popular poojas retrieved successfully',
      data: { popularPoojas: featuredPoojas }
    });

  } catch (error) {
    console.error('Get Featured Popular Poojas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving featured popular poojas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get popular poojas by category
// @route   GET /api/popular-poojas/category/:category
// @access  Public
const getPopularPoojasByCategory = async (req, res) => {
  try {
    const { category } = req.params;

    // Get all popular poojas for the category without pagination
    const popularPoojas = await PopularPooja.find({ category, isActive: true })
      .populate('relatedPuja', 'name category type image price');

    res.status(200).json({
      success: true,
      message: `Popular poojas for ${category} category retrieved successfully`,
      data: {
        popularPoojas,
        category,
        pagination: null // No pagination since we're returning all poojas
      }
    });

  } catch (error) {
    console.error('Get Popular Poojas by Category Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving popular poojas by category',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Seed popular poojas data
// @route   POST /api/popular-poojas/seed
// @access  Private (Admin only)
const seedPopularPoojas = async (req, res) => {
  try {
    // Clear existing data (optional)
    if (req.query.clear === 'true') {
      await PopularPooja.deleteMany({});
    }

    const popularPoojasData = [
      {
        title: 'MahaShivratri',
        description: 'Sacred night dedicated to Lord Shiva with special prayers and rituals',
        image: 'https://example.com/mahashivratri.jpg',
        category: 'festival',
        benefits: ['Spiritual purification', 'Lord Shiva blessings', 'Inner peace'],
        occasion: 'MahaShivratri Festival',
        duration: '3-4 hours',
        price: { min: 2100, max: 5100 },
        tags: ['shiva', 'festival', 'night-ritual'],
        isFeatured: true,
        displayOrder: 1,
        popularityScore: 95
      },
      {
        title: 'Ganesh Chaturthi',
        description: 'Celebrate Lord Ganesha with traditional prayers and offerings',
        image: 'https://example.com/ganesh-chaturthi.jpg',
        category: 'festival',
        benefits: ['Remove obstacles', 'New beginnings', 'Prosperity'],
        occasion: 'Ganesh Chaturthi',
        duration: '2-3 hours',
        price: { min: 1500, max: 3500 },
        tags: ['ganesha', 'festival', 'new-beginnings'],
        isFeatured: true,
        displayOrder: 2,
        popularityScore: 90
      },
      {
        title: 'Lakshmi Puja',
        description: 'Worship Goddess Lakshmi for wealth and prosperity',
        image: 'https://example.com/lakshmi-puja.jpg',
        category: 'festival',
        benefits: ['Wealth attraction', 'Financial stability', 'Prosperity'],
        occasion: 'Diwali / Friday evenings',
        duration: '1-2 hours',
        price: { min: 1100, max: 2500 },
        tags: ['lakshmi', 'wealth', 'prosperity', 'diwali'],
        isFeatured: true,
        displayOrder: 3,
        popularityScore: 88
      },
      {
        title: 'Griha Pravesh Puja',
        description: 'House warming ceremony for new home blessings',
        image: 'https://example.com/griha-pravesh.jpg',
        category: 'griha-pravesh',
        benefits: ['Home protection', 'Positive energy', 'Family harmony'],
        occasion: 'New house entry',
        duration: '2-3 hours',
        price: { min: 2500, max: 5000 },
        tags: ['house-warming', 'new-home', 'protection'],
        isFeatured: true,
        displayOrder: 4,
        popularityScore: 85
      },
      {
        title: 'Satyanarayan Puja',
        description: 'Monthly worship of Lord Vishnu for overall well-being',
        image: 'https://example.com/satyanarayan.jpg',
        category: 'daily',
        benefits: ['Family well-being', 'Success in endeavors', 'Peace'],
        occasion: 'Monthly / Special occasions',
        duration: '2-3 hours',
        price: { min: 1500, max: 3000 },
        tags: ['vishnu', 'monthly', 'family-welfare'],
        isFeatured: false,
        displayOrder: 5,
        popularityScore: 80
      },
      {
        title: 'Karva Chauth Puja',
        description: 'Special puja for married women for husband\'s long life',
        image: 'https://example.com/karva-chauth.jpg',
        category: 'karva-chauth',
        benefits: ['Husband\'s well-being', 'Marital bliss', 'Long life'],
        occasion: 'Karva Chauth',
        duration: '1-2 hours',
        price: { min: 800, max: 1500 },
        tags: ['married-women', 'husband', 'fasting'],
        isFeatured: true,
        displayOrder: 6,
        popularityScore: 75
      }
    ];

    const createdPoojas = await PopularPooja.insertMany(popularPoojasData);

    res.status(201).json({
      success: true,
      message: 'Popular poojas seeded successfully',
      data: {
        count: createdPoojas.length,
        popularPoojas: createdPoojas
      }
    });

  } catch (error) {
    console.error('Seed Popular Poojas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while seeding popular poojas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getPopularPoojas,
  getPopularPoojaById,
  createPopularPooja,
  updatePopularPooja,
  deletePopularPooja,
  restorePopularPooja,
  getFeaturedPopularPoojas,
  getPopularPoojasByCategory,
  seedPopularPoojas
};