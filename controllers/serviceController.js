const { body, validationResult } = require('express-validator');
const Service = require('../models/Service');

// ✅ Validation middleware
exports.validateService = [
  body('title')
    .notEmpty().withMessage('Service title is required')
    .isLength({ min: 2, max: 100 }).withMessage('Service title must be between 2 and 100 characters'),
  body('description')
    .notEmpty().withMessage('Service description is required')
    .isLength({ min: 10, max: 1000 }).withMessage('Service description must be between 10 and 1000 characters'),
  body('category')
    .notEmpty().withMessage('Service category is required')
    .isIn(['book-pandit', 'pooja-samagri', 'decoration', 'catering', 'other'])
    .withMessage('Category must be one of: book-pandit, pooja-samagri, decoration, catering, other'),
  body('price')
    .notEmpty().withMessage('Service price is required')
    .isNumeric().withMessage('Price must be a number'),
  body('duration')
    .notEmpty().withMessage('Service duration is required'),
  body('location')
    .notEmpty().withMessage('Service location is required')
];

// ✅ Get all services
exports.getAllServices = async (req, res) => {
  try {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.limit);
    
    const filter = {};

    if (req.query.category) filter.category = req.query.category;
    if (req.query.location) filter.location = { $regex: req.query.location, $options: 'i' };
    if (req.query.availability !== undefined) filter.availability = req.query.availability === 'true';

    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = parseFloat(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = parseFloat(req.query.maxPrice);
    }

    // Handle isActive filter separately - if not provided, show all services
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    let sort = { createdAt: -1 };
    if (req.query.sortBy) {
      const sortField = req.query.sortBy;
      const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
      sort = { [sortField]: sortOrder };
    }

    // Check if this is the /all route (no pagination)
    const isAllRoute = req.path === '/all' || req.path.endsWith('/all');
    
    // Always get the total count of services matching the filter
    const total = await Service.countDocuments(filter);
    
    let services;
    if (isAllRoute) {
      // Return all services without pagination
      services = await Service.find(filter)
        .populate('provider', 'fullName email')
        .sort(sort);
    } else if (isNaN(page) && isNaN(limit)) {
      // If no pagination params provided on regular route, use default pagination
      const pageNum = 1;
      const limitNum = 10;
      const skip = (pageNum - 1) * limitNum;
      
      services = await Service.find(filter)
        .populate('provider', 'fullName email')
        .sort(sort)
        .skip(skip)
        .limit(limitNum);
    } else {
      // Apply pagination when requested
      const pageNum = isNaN(page) ? 1 : page;
      const limitNum = isNaN(limit) ? 10 : limit;
      const skip = (pageNum - 1) * limitNum;
      
      services = await Service.find(filter)
        .populate('provider', 'fullName email')
        .sort(sort)
        .skip(skip)
        .limit(limitNum);
    }

    res.status(200).json({
      success: true,
      message: 'Services retrieved successfully',
      data: {
        services,
        pagination: isAllRoute ? null : {
          currentPage: isNaN(page) ? (isNaN(limit) ? 1 : null) : page,
          totalPages: isNaN(limit) ? null : Math.ceil(total / limit),
          totalServices: total
        }
      }
    });
  } catch (error) {
    console.error('Get All Services Error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching services' });
  }
};

// ✅ Get single service
exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id).populate('provider', 'fullName email role');
    if (!service || !service.isActive) {
      return res.status(404).json({ success: false, message: 'Service not found or inactive' });
    }
    res.status(200).json({ success: true, data: { service } });
  } catch (error) {
    console.error('Get Service Error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching service' });
  }
};

// ✅ Create service
exports.createService = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    }

    req.body.provider = req.user.id;
    const service = await Service.create(req.body);
    await service.populate('provider', 'fullName email');

    res.status(201).json({ success: true, message: 'Service created successfully', data: { service } });
  } catch (error) {
    console.error('Create Service Error:', error);
    res.status(500).json({ success: false, message: 'Server error while creating service' });
  }
};

// ✅ Update service
exports.updateService = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    }

    let service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    if (service.provider.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this service' });
    }

    service = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('provider', 'fullName email');

    res.status(200).json({ success: true, message: 'Service updated successfully', data: { service } });
  } catch (error) {
    console.error('Update Service Error:', error);
    res.status(500).json({ success: false, message: 'Server error while updating service' });
  }
};

// ✅ Delete service (soft delete)
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    if (service.provider.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this service' });
    }

    service.isActive = false;
    await service.save();

    res.status(200).json({ success: true, message: 'Service deleted successfully' });
  } catch (error) {
    console.error('Delete Service Error:', error);
    res.status(500).json({ success: false, message: 'Server error while deleting service' });
  }
};

// ✅ Search services
exports.searchServices = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ success: false, message: 'Search query is required' });

    const services = await Service.searchServices(q).populate('provider', 'fullName email').limit(20);
    res.status(200).json({ success: true, data: { services, count: services.length } });
  } catch (error) {
    console.error('Search Services Error:', error);
    res.status(500).json({ success: false, message: 'Server error while searching services' });
  }
};

// ✅ Get services by category
exports.getServicesByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const services = await Service.findByCategory(category).populate('provider', 'fullName email');
    res.status(200).json({
      success: true,
      message: `Services in ${category} category retrieved successfully`,
      data: { services, count: services.length }
    });
  } catch (error) {
    console.error('Get Services By Category Error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching services by category' });
  }
};

// ✅ Seed services data
exports.seedServices = async (req, res) => {
  try {
    // Check if services already exist
    const existingServices = await Service.countDocuments();
    if (existingServices > 0) {
      return res.status(400).json({
        success: false,
        message: 'Services already exist. Use this endpoint only for initial setup.'
      });
    }

    const sampleServices = [
      {
        title: 'Experienced Pandit for Griha Pravesh',
        description: 'Qualified and experienced pandit for house warming ceremony with all required materials and traditional procedures',
        category: 'book-pandit',
        price: 1500,
        duration: '2-3 hours',
        location: 'Delhi NCR',
        availability: true,
        provider: req.user._id,
        images: ['https://example.com/pandit1.jpg'],
        features: ['Traditional ceremonies', 'All materials included', 'Experienced pandit'],
        tags: ['griha-pravesh', 'house-warming', 'pandit']
      },
      {
        title: 'Complete Diwali Pooja Samagri Kit',
        description: 'All essential items for Diwali pooja including diyas, incense, flowers, prasad items, and traditional decorations',
        category: 'pooja-samagri',
        price: 750,
        duration: 'Delivery within 2 hours',
        location: 'Mumbai, Maharashtra',
        availability: true,
        provider: req.user._id,
        images: ['https://example.com/samagri1.jpg'],
        features: ['Fresh flowers', 'Quality incense', 'Traditional items'],
        tags: ['diwali', 'pooja', 'samagri', 'festival']
      },
      {
        title: 'Premium Wedding Decoration Package',
        description: 'Complete wedding decoration service with flowers, lights, mandap setup, and traditional themes',
        category: 'decoration',
        price: 25000,
        duration: 'Full day setup',
        location: 'Pune, Maharashtra',
        availability: true,
        provider: req.user._id,
        images: ['https://example.com/decoration1.jpg'],
        features: ['Mandap decoration', 'Flower arrangements', 'Lighting setup'],
        tags: ['wedding', 'decoration', 'mandap', 'flowers']
      },
      {
        title: 'Traditional Vegetarian Wedding Catering',
        description: 'Authentic vegetarian catering service for weddings and religious ceremonies with traditional recipes',
        category: 'catering',
        price: 15000,
        duration: 'Event day service',
        location: 'Jaipur, Rajasthan',
        availability: true,
        provider: req.user._id,
        images: ['https://example.com/catering1.jpg'],
        features: ['Pure vegetarian', 'Traditional recipes', 'Professional service'],
        tags: ['catering', 'vegetarian', 'wedding', 'traditional']
      }
    ];

    const services = await Service.insertMany(sampleServices);

    res.status(201).json({
      success: true,
      message: 'Sample services seeded successfully',
      data: { services, count: services.length }
    });
  } catch (error) {
    console.error('Seed Services Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while seeding services'
    });
  }
};
