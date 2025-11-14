const { validationResult } = require('express-validator');
const PopularPooja = require('../models/PopularPooja');
const Puja = require('../models/Puja');
const Service = require('../models/Service');
const Pandit = require('../models/Pandit');
const User = require('../models/User');
const Booking = require('../models/Booking');

// @desc    Create pandit profile
// @route   POST /api/pandit/profile
// @access  Private (Pandit and Admin)
const createPanditProfile = async (req, res) => {
  try {
    // Ensure req.body exists
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is required'
      });
    }

    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    let userId;
    
    // Check if user is admin
    if (req.user.role === 'admin') {
      const { userId: providedUserId } = req.body;
      if (!providedUserId) {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a userId in the request body to create a pandit profile'
        });
      }
      userId = providedUserId;
    } else {
      userId = req.user.id;
    }

    const existingPandit = await Pandit.findOne({ user: userId });
    if (existingPandit) {
      return res.status(400).json({
        success: false,
        message: 'Pandit profile already exists for this user'
      });
    }

    const {
      displayName,
      specialization,
      experience,
      languages,
      location,
      availability,
      pricing,
      bio
    } = req.body;

    const panditData = {
      user: userId,
      displayName: displayName || req.user.fullName || 'Pandit',
      specialization: specialization || ['all'],
      experience: experience || { years: 0, description: 'New pandit' },
      languages: languages || ['Hindi'],
      location: {
        city: (location && location.city) || 'Delhi',
        state: (location && location.state) || 'Delhi',
        serviceAreas: (location && location.serviceAreas) || ['Delhi']
      },
      availability: availability || { 
        isAvailable: true, 
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] 
      },
      pricing: pricing || { baseCharge: 1000, travelCharge: 0, currency: 'INR' },
      bio: bio || 'Experienced pandit ready to serve you',
      isVerified: false,
      isActive: true
    };

    const pandit = await Pandit.create(panditData);

    res.status(201).json({
      success: true,
      message: 'Pandit profile created successfully',
      data: { pandit }
    });

  } catch (error) {
    console.error('Create Pandit Profile Error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed while creating pandit profile',
        errors: Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message
        }))
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error while creating pandit profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get pandit profile
// @route   GET /api/pandit/profile
// @access  Private (Pandit and Admin)
const getPanditProfile = async (req, res) => {
  try {
    let pandit;
    
    if (req.user.role === 'admin') {
      const panditId = req.query.panditId;
      if (panditId) {
        pandit = await Pandit.findById(panditId).populate('user', 'fullName email phone');
        if (!pandit) {
          return res.status(404).json({
            success: false,
            message: 'Pandit not found'
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a panditId query parameter to retrieve a pandit profile'
        });
      }
    } else {
      pandit = await Pandit.findOne({ user: req.user.id })
        .populate('user', 'fullName email phone');

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }
    }

    const popularPoojas = await PopularPooja.find({ createdBy: pandit._id, isActive: true })
      .sort({ createdAt: -1 });
      
    const pujas = await Puja.find({ createdBy: pandit._id, isActive: true })
      .sort({ createdAt: -1 });
      
    const services = await Service.find({ createdBy: pandit._id, isActive: true })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Pandit profile retrieved successfully',
      data: { 
        pandit,
        contentSummary: {
          popularPoojas: popularPoojas.length,
          pujas: pujas.length,
          services: services.length
        },
        popularPoojas,
        pujas,
        services
      }
    });

  } catch (error) {
    console.error('Get Pandit Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving pandit profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update pandit profile
// @route   PUT /api/pandit/profile
// @access  Private (Pandit and Admin)
const updatePanditProfile = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is required'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    let pandit;
    
    if (req.user.role === 'admin') {
      const panditId = req.body.panditId;
      if (!panditId) {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a panditId in the request body to update a pandit profile'
        });
      }
      
      pandit = await Pandit.findById(panditId);
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Specified pandit not found'
        });
      }
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }
    }

    const {
      displayName,
      specialization,
      experience,
      languages,
      location,
      availability,
      pricing,
      bio
    } = req.body;

    pandit.displayName = displayName || pandit.displayName;
    pandit.specialization = specialization || pandit.specialization;
    pandit.experience = experience || pandit.experience;
    pandit.languages = languages || pandit.languages;
    pandit.location = location || pandit.location;
    pandit.availability = availability || pandit.availability;
    pandit.pricing = pricing || pandit.pricing;
    pandit.bio = bio || pandit.bio;

    await pandit.save();

    res.status(200).json({
      success: true,
      message: 'Pandit profile updated successfully',
      data: { pandit }
    });

  } catch (error) {
    console.error('Update Pandit Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating pandit profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get pandit's own popular poojas
// @route   GET /api/pandit/popular-poojas
// @access  Private (Pandit and Admin)
const getPanditPopularPoojas = async (req, res) => {
  try {
    let pandit;
    
    if (req.user.role === 'admin') {
      const panditId = req.query.panditId;
      if (panditId) {
        pandit = await Pandit.findById(panditId);
        if (!pandit) {
          return res.status(404).json({
            success: false,
            message: 'Pandit not found'
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a panditId query parameter to retrieve popular poojas'
        });
      }
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });
      
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }
    }

    const popularPoojas = await PopularPooja.find({ createdBy: pandit._id })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Pandit popular poojas retrieved successfully',
      data: { 
        popularPoojas,
        count: popularPoojas.length
      }
    });

  } catch (error) {
    console.error('Get Pandit Popular Poojas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving pandit popular poojas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create popular pooja for pandit
// @route   POST /api/pandit/popular-poojas
// @access  Private (Pandit and Admin)
const createPanditPopularPooja = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is required'
      });
    }

    let pandit;
    
    if (req.user.role === 'admin') {
      const panditId = req.body.panditId;
      if (!panditId) {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a panditId in the request body to create a popular pooja'
        });
      }
      
      pandit = await Pandit.findById(panditId);
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Specified pandit not found'
        });
      }
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }
    }

    let { title, description, category, benefits, duration, price, image, isFeatured, tags } = req.body;

    if (typeof price === 'string' || !price) {
      price = {
        min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
        max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
        currency: req.body['price.currency'] || 'INR'
      };
    }

    if (typeof tags === 'string') {
      try {
        tags = JSON.parse(tags);
      } catch (e) {
        return res.status(400).json({
          success: false,
          message: 'Invalid tags format. Tags must be a valid JSON array.'
        });
      }
    }

    isFeatured = isFeatured === 'true' || isFeatured === true ? true : false;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Title is required'
      });
    }

    if (!description) {
      return res.status(400).json({
        success: false,
        message: 'Description is required'
      });
    }

    if (!category) {
      return res.status(400).json({
        success: false,
        message: 'Category is required'
      });
    }

    if (!price || typeof price !== 'object' || price.min === undefined || price.max === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Price object with min and max values is required'
      });
    }

    const popularPoojaData = {
      title,
      description,
      category,
      price,
      isFeatured,
      createdBy: pandit._id,
      isActive: true
    };

    if (benefits !== undefined) popularPoojaData.benefits = benefits;
    if (duration !== undefined) popularPoojaData.duration = duration;
    if (image !== undefined) popularPoojaData.image = image;
    if (tags !== undefined) popularPoojaData.tags = tags;

    const popularPooja = await PopularPooja.create(popularPoojaData);

    res.status(201).json({
      success: true,
      message: 'Popular pooja created successfully',
      data: { popularPooja }
    });

  } catch (error) {
    console.error('Create Pandit Popular Pooja Error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed while creating popular pooja',
        errors: Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message
        }))
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error while creating popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update pandit's popular pooja
// @route   PUT /api/pandit/popular-poojas/:id
// @access  Private (Pandit and Admin)
const updatePanditPopularPooja = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is required'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    let pandit;
    
    if (req.user.role === 'admin') {
      const popularPooja = await PopularPooja.findById(req.params.id);
      
      if (!popularPooja) {
        return res.status(404).json({
          success: false,
          message: 'Popular pooja not found'
        });
      }
      
      let { price, tags, isFeatured } = req.body;

      if (typeof price === 'string' || !price) {
        price = {
          min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
          max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
          currency: req.body['price.currency'] || undefined
        };
      }

      if (typeof tags === 'string') {
        try {
          tags = JSON.parse(tags);
        } catch (e) {
          return res.status(400).json({
            success: false,
            message: 'Invalid tags format. Tags must be a valid JSON array.'
          });
        }
      }

      isFeatured = isFeatured === 'true' || isFeatured === true ? true : isFeatured === 'false' || isFeatured === false ? false : undefined;

      const updatedFields = { ...req.body, updatedAt: Date.now() };
      if (price && (price.min !== undefined || price.max !== undefined || price.currency !== undefined)) updatedFields.price = price;
      if (tags !== undefined) updatedFields.tags = tags;
      if (isFeatured !== undefined) updatedFields.isFeatured = isFeatured;

      delete updatedFields.panditId;
      delete updatedFields.createdBy;

      Object.assign(popularPooja, updatedFields);
      await popularPooja.save();

      res.status(200).json({
        success: true,
        message: 'Popular pooja updated successfully',
        data: { popularPooja }
      });
      return;
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }

      const popularPooja = await PopularPooja.findOne({
        _id: req.params.id,
        createdBy: pandit._id
      });

      if (!popularPooja) {
        return res.status(404).json({
          success: false,
          message: 'Popular pooja not found or you do not have permission to update it'
        });
      }

      let { price, tags, isFeatured } = req.body;

      if (typeof price === 'string' || !price) {
        price = {
          min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
          max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
          currency: req.body['price.currency'] || undefined
        };
      }

      if (typeof tags === 'string') {
        try {
          tags = JSON.parse(tags);
        } catch (e) {
          return res.status(400).json({
            success: false,
            message: 'Invalid tags format. Tags must be a valid JSON array.'
          });
        }
      }

      isFeatured = isFeatured === 'true' || isFeatured === true ? true : isFeatured === 'false' || isFeatured === false ? false : undefined;

      const updatedFields = { ...req.body, updatedAt: Date.now() };
      if (price && (price.min !== undefined || price.max !== undefined || price.currency !== undefined)) updatedFields.price = price;
      if (tags !== undefined) updatedFields.tags = tags;
      if (isFeatured !== undefined) updatedFields.isFeatured = isFeatured;

      Object.assign(popularPooja, updatedFields);
      await popularPooja.save();

      res.status(200).json({
        success: true,
        message: 'Popular pooja updated successfully',
        data: { popularPooja }
      });
    }

  } catch (error) {
    console.error('Update Pandit Popular Pooja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete pandit's popular pooja
// @route   DELETE /api/pandit/popular-poojas/:id
// @access  Private (Pandit and Admin)
const deletePanditPopularPooja = async (req, res) => {
  try {
    let pandit;
    
    if (req.user.role === 'admin') {
      const popularPooja = await PopularPooja.findById(req.params.id);
      
      if (!popularPooja) {
        return res.status(404).json({
          success: false,
          message: 'Popular pooja not found'
        });
      }
      
      popularPooja.isActive = false;
      popularPooja.updatedAt = Date.now();
      await popularPooja.save();

      res.status(200).json({
        success: true,
        message: 'Popular pooja deleted successfully'
      });
      return;
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }

      const popularPooja = await PopularPooja.findOne({
        _id: req.params.id,
        createdBy: pandit._id
      });

      if (!popularPooja) {
        return res.status(404).json({
          success: false,
          message: 'Popular pooja not found or you do not have permission to delete it'
        });
      }

      popularPooja.isActive = false;
      popularPooja.updatedAt = Date.now();
      await popularPooja.save();

      res.status(200).json({
        success: true,
        message: 'Popular pooja deleted successfully'
      });
    }

  } catch (error) {
    console.error('Delete Pandit Popular Pooja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting popular pooja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get pandit's own pujas
// @route   GET /api/pandit/pujas
// @access  Private (Pandit and Admin)
const getPanditPujas = async (req, res) => {
  try {
    let pandit;
    
    if (req.user.role === 'admin') {
      const panditId = req.query.panditId;
      if (panditId) {
        pandit = await Pandit.findById(panditId);
        if (!pandit) {
          return res.status(404).json({
            success: false,
            message: 'Pandit not found'
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a panditId query parameter to retrieve pujas'
        });
      }
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });
      
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }
    }

    const pujas = await Puja.find({ createdBy: pandit._id })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Pandit pujas retrieved successfully',
      data: { 
        pujas,
        count: pujas.length
      }
    });

  } catch (error) {
    console.error('Get Pandit Pujas Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving pandit pujas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create puja for pandit
// @route   POST /api/pandit/pujas
// @access  Private (Pandit and Admin)
const createPanditPuja = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is required'
      });
    }

    let pandit;
    
    if (req.user.role === 'admin') {
      const panditId = req.body.panditId;
      if (!panditId) {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a panditId in the request body to create a puja'
        });
      }
      
      pandit = await Pandit.findById(panditId);
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Specified pandit not found'
        });
      }
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }
    }

    let { name, description, category, type, duration, price, image, isFeatured, tags } = req.body;

    if (typeof price === 'string' || !price) {
      price = {
        min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
        max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
        currency: req.body['price.currency'] || 'INR'
      };
    }

    if (typeof tags === 'string') {
      try {
        tags = JSON.parse(tags);
      } catch (e) {
        return res.status(400).json({
          success: false,
          message: 'Invalid tags format. Tags must be a valid JSON array.'
        });
      }
    }

    isFeatured = isFeatured === 'true' || isFeatured === true ? true : false;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    if (!description) {
      return res.status(400).json({
        success: false,
        message: 'Description is required'
      });
    }

    if (!category) {
      return res.status(400).json({
        success: false,
        message: 'Category is required'
      });
    }

    if (!type) {
      return res.status(400).json({
        success: false,
        message: 'Type is required'
      });
    }

    if (!price || typeof price !== 'object' || price.min === undefined || price.max === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Price object with min and max values is required'
      });
    }

    const pujaData = {
      name,
      description,
      category,
      type,
      price,
      isFeatured,
      createdBy: pandit._id,
      isActive: true
    };

    if (duration !== undefined) pujaData.duration = duration;
    if (image !== undefined) pujaData.image = image;
    if (tags !== undefined) pujaData.tags = tags;

    const puja = await Puja.create(pujaData);

    res.status(201).json({
      success: true,
      message: 'Puja created successfully',
      data: { puja }
    });

  } catch (error) {
    console.error('Create Pandit Puja Error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed while creating puja',
        errors: Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message
        }))
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error while creating puja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update pandit's puja
// @route   PUT /api/pandit/pujas/:id
// @access  Private (Pandit and Admin)
const updatePanditPuja = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is required'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    let pandit;
    
    if (req.user.role === 'admin') {
      const puja = await Puja.findById(req.params.id);
      
      if (!puja) {
        return res.status(404).json({
          success: false,
          message: 'Puja not found'
        });
      }
      
      let { price, tags, isFeatured } = req.body;

      if (typeof price === 'string' || !price) {
        price = {
          min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
          max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
          currency: req.body['price.currency'] || undefined
        };
      }

      if (typeof tags === 'string') {
        try {
          tags = JSON.parse(tags);
        } catch (e) {
          return res.status(400).json({
            success: false,
            message: 'Invalid tags format. Tags must be a valid JSON array.'
          });
        }
      }

      isFeatured = isFeatured === 'true' || isFeatured === true ? true : isFeatured === 'false' || isFeatured === false ? false : undefined;

      const updatedFields = { ...req.body, updatedAt: Date.now() };
      if (price && (price.min !== undefined || price.max !== undefined || price.currency !== undefined)) updatedFields.price = price;
      if (tags !== undefined) updatedFields.tags = tags;
      if (isFeatured !== undefined) updatedFields.isFeatured = isFeatured;

      delete updatedFields.panditId;
      delete updatedFields.createdBy;

      Object.assign(puja, updatedFields);
      await puja.save();

      res.status(200).json({
        success: true,
        message: 'Puja updated successfully',
        data: { puja }
      });
      return;
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }

      const puja = await Puja.findOne({
        _id: req.params.id,
        createdBy: pandit._id
      });

      if (!puja) {
        return res.status(404).json({
          success: false,
          message: 'Puja not found or you do not have permission to update it'
        });
      }

      let { price, tags, isFeatured } = req.body;

      if (typeof price === 'string' || !price) {
        price = {
          min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
          max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
          currency: req.body['price.currency'] || undefined
        };
      }

      if (typeof tags === 'string') {
        try {
          tags = JSON.parse(tags);
        } catch (e) {
          return res.status(400).json({
            success: false,
            message: 'Invalid tags format. Tags must be a valid JSON array.'
          });
        }
      }

      isFeatured = isFeatured === 'true' || isFeatured === true ? true : isFeatured === 'false' || isFeatured === false ? false : undefined;

      const updatedFields = { ...req.body, updatedAt: Date.now() };
      if (price && (price.min !== undefined || price.max !== undefined || price.currency !== undefined)) updatedFields.price = price;
      if (tags !== undefined) updatedFields.tags = tags;
      if (isFeatured !== undefined) updatedFields.isFeatured = isFeatured;

      Object.assign(puja, updatedFields);
      await puja.save();

      res.status(200).json({
        success: true,
        message: 'Puja updated successfully',
        data: { puja }
      });
    }

  } catch (error) {
    console.error('Update Pandit Puja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating puja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete pandit's puja
// @route   DELETE /api/pandit/pujas/:id
// @access  Private (Pandit and Admin)
const deletePanditPuja = async (req, res) => {
  try {
    let pandit;
    
    if (req.user.role === 'admin') {
      const puja = await Puja.findById(req.params.id);
      
      if (!puja) {
        return res.status(404).json({
          success: false,
          message: 'Puja not found'
        });
      }
      
      puja.isActive = false;
      puja.updatedAt = Date.now();
      await puja.save();

      res.status(200).json({
        success: true,
        message: 'Puja deleted successfully'
      });
      return;
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }

      const puja = await Puja.findOne({
        _id: req.params.id,
        createdBy: pandit._id
      });

      if (!puja) {
        return res.status(404).json({
          success: false,
          message: 'Puja not found or you do not have permission to delete it'
        });
      }

      puja.isActive = false;
      puja.updatedAt = Date.now();
      await puja.save();

      res.status(200).json({
        success: true,
        message: 'Puja deleted successfully'
      });
    }

  } catch (error) {
    console.error('Delete Pandit Puja Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting puja',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get pandit's own services
// @route   GET /api/pandit/services
// @access  Private (Pandit and Admin)
const getPanditServices = async (req, res) => {
  try {
    let pandit;
    
    if (req.user.role === 'admin') {
      const panditId = req.query.panditId;
      if (panditId) {
        pandit = await Pandit.findById(panditId);
        if (!pandit) {
          return res.status(404).json({
            success: false,
            message: 'Pandit not found'
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'Admins must specify a panditId query parameter to retrieve services'
        });
      }
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });
      
      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }
    }

    const services = await Service.find({ createdBy: pandit._id })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Pandit services retrieved successfully',
      data: { 
        services,
        count: services.length
      }
    });

  } catch (error) {
    console.error('Get Pandit Services Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving pandit services',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create service for pandit
// @route   POST /api/pandit/services
// @access  Private (Pandit and Admin)
const createPanditService = async (req, res) => {
  try {
    console.log("📩 Request Body:", req.body);

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ success: false, message: "Request body is required" });
    }

    let pandit;
    if (req.user.role === "admin") {
      const panditId = req.body.panditId;
      if (!panditId) return res.status(400).json({ success: false, message: "Admins must specify a panditId" });
      pandit = await Pandit.findById(panditId);
      if (!pandit) return res.status(404).json({ success: false, message: "Specified pandit not found" });
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });
      if (!pandit) return res.status(404).json({ success: false, message: "Pandit profile not found" });
    }

    let { title, description, category, price, currency, duration, location, image, images, availability, tags } = req.body;

    // Validate required fields
    if (!title || title.trim().length < 2) {
      return res.status(400).json({ success: false, message: "Title is required and must be at least 2 characters" });
    }

    if (!description || description.trim().length < 10) {
      return res.status(400).json({ success: false, message: "Description is required and must be at least 10 characters" });
    }

    if (!category) return res.status(400).json({ success: false, message: "Category is required" });

    if (!price || isNaN(Number(price))) return res.status(400).json({ success: false, message: "Price must be a valid number" });
    price = Number(price);
    currency = currency || "INR";

    if (!duration) return res.status(400).json({ success: false, message: "Duration is required" });
    if (!location) return res.status(400).json({ success: false, message: "Location is required" });

    // Tags
    if (typeof tags === "string") {
      try { tags = JSON.parse(tags); } catch { tags = [tags]; }
    } else if (!Array.isArray(tags)) tags = [];

    const serviceData = {
      title: title.trim(),
      description: description.trim(),
      category,
      price,
      currency,
      duration,
      location,
      provider: pandit.user || pandit._id,
      image: image || "",
      images: images || [],
      availability: availability === false ? false : true,
      tags
    };

    const service = await Service.create(serviceData);

    return res.status(201).json({
      success: true,
      message: "Service created successfully",
      data: { service }
    });

  } catch (error) {
    console.error("❌ Create Pandit Service Error:", error);
    return res.status(500).json({ success: false, message: "Server error while creating service", error: error.message });
  }
};



// @desc    Update pandit's service
// @route   PUT /api/pandit/services/:id
// @access  Private (Pandit and Admin)
const updatePanditService = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is required'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    let pandit;
    
    if (req.user.role === 'admin') {
      const service = await Service.findById(req.params.id);
      
      if (!service) {
        return res.status(404).json({
          success: false,
          message: 'Service not found'
        });
      }
      
      let { price, tags, isFeatured } = req.body;

      if (typeof price === 'string' || !price) {
        price = {
          min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
          max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
          currency: req.body['price.currency'] || undefined
        };
      }

      if (typeof tags === 'string') {
        try {
          tags = JSON.parse(tags);
        } catch (e) {
          return res.status(400).json({
            success: false,
            message: 'Invalid tags format. Tags must be a valid JSON array.'
          });
        }
      }

      isFeatured = isFeatured === 'true' || isFeatured === true ? true : isFeatured === 'false' || isFeatured === false ? false : undefined;

      const updatedFields = { ...req.body, updatedAt: Date.now() };
      if (price && (price.min !== undefined || price.max !== undefined || price.currency !== undefined)) updatedFields.price = price;
      if (tags !== undefined) updatedFields.tags = tags;
      if (isFeatured !== undefined) updatedFields.isFeatured = isFeatured;

      delete updatedFields.panditId;
      delete updatedFields.createdBy;

      Object.assign(service, updatedFields);
      await service.save();

      res.status(200).json({
        success: true,
        message: 'Service updated successfully',
        data: { service }
      });
      return;
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }

      const service = await Service.findOne({
        _id: req.params.id,
        createdBy: pandit._id
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: 'Service not found or you do not have permission to update it'
        });
      }

      let { price, tags, isFeatured } = req.body;

      if (typeof price === 'string' || !price) {
        price = {
          min: req.body['price.min'] ? Number(req.body['price.min']) : undefined,
          max: req.body['price.max'] ? Number(req.body['price.max']) : undefined,
          currency: req.body['price.currency'] || undefined
        };
      }

      if (typeof tags === 'string') {
        try {
          tags = JSON.parse(tags);
        } catch (e) {
          return res.status(400).json({
            success: false,
            message: 'Invalid tags format. Tags must be a valid JSON array.'
          });
        }
      }

      isFeatured = isFeatured === 'true' || isFeatured === true ? true : isFeatured === 'false' || isFeatured === false ? false : undefined;

      const updatedFields = { ...req.body, updatedAt: Date.now() };
      if (price && (price.min !== undefined || price.max !== undefined || price.currency !== undefined)) updatedFields.price = price;
      if (tags !== undefined) updatedFields.tags = tags;
      if (isFeatured !== undefined) updatedFields.isFeatured = isFeatured;

      Object.assign(service, updatedFields);
      await service.save();

      res.status(200).json({
        success: true,
        message: 'Service updated successfully',
        data: { service }
      });
    }

  } catch (error) {
    console.error('Update Pandit Service Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating service',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete pandit's service
// @route   DELETE /api/pandit/services/:id
// @access  Private (Pandit and Admin)
const deletePanditService = async (req, res) => {
  try {
    let pandit;
    
    if (req.user.role === 'admin') {
      const service = await Service.findById(req.params.id);
      
      if (!service) {
        return res.status(404).json({
          success: false,
          message: 'Service not found'
        });
      }
      
      service.isActive = false;
      service.updatedAt = Date.now();
      await service.save();

      res.status(200).json({
        success: true,
        message: 'Service deleted successfully'
      });
      return;
    } else {
      pandit = await Pandit.findOne({ user: req.user.id });

      if (!pandit) {
        return res.status(404).json({
          success: false,
          message: 'Pandit profile not found'
        });
      }

      const service = await Service.findOne({
        _id: req.params.id,
        createdBy: pandit._id
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: 'Service not found or you do not have permission to delete it'
        });
      }

      service.isActive = false;
      service.updatedAt = Date.now();
      await service.save();

      res.status(200).json({
        success: true,
        message: 'Service deleted successfully'
      });
    }

  } catch (error) {
    console.error('Delete Pandit Service Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting service',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get Pandit Dashboard Data
// @route   GET /api/pandit/dashboard
// @access  Private (Pandit only)
const getPanditDashboard = async (req, res) => {
  try {
    // Find pandit profile
    const pandit = await Pandit.findOne({ user: req.user.id });

    if (!pandit) {
      return res.status(404).json({
        success: false,
        message: 'Pandit profile not found'
      });
    }

    // Get all bookings for this pandit's pujas
    const panditPujas = await Puja.find({ createdBy: pandit._id }).select('_id');
    const pujaIds = panditPujas.map(puja => puja._id);

    // Total bookings count
    const totalBookings = await Booking.countDocuments({
      puja: { $in: pujaIds }
    });

    // Pending bookings count
    const pendingBookings = await Booking.countDocuments({
      puja: { $in: pujaIds },
      status: { $in: ['pending', 'confirmed'] }
    });

    // Completed bookings count
    const completedBookings = await Booking.countDocuments({
      puja: { $in: pujaIds },
      status: 'completed'
    });

    // Calculate total earnings from completed and paid bookings
    const earningsData = await Booking.aggregate([
      {
        $match: {
          puja: { $in: pujaIds },
          status: 'completed',
          'payment.status': 'paid'
        }
      },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: '$pricing.totalAmount' }
        }
      }
    ]);

    const totalEarnings = earningsData.length > 0 ? earningsData[0].totalEarnings : 0;

    // Calculate total balance (you can modify this logic based on your withdrawal system)
    // For now, assuming 20% platform fee
    const platformFee = 0.20;
    const totalBalance = totalEarnings * (1 - platformFee);

    // Get rating from pandit profile
    const rating = pandit.rating?.average || 0;
    const ratingCount = pandit.rating?.count || 0;

    // Get recent bookings
    const recentBookings = await Booking.find({
      puja: { $in: pujaIds }
    })
      .populate('user', 'fullName phone email')
      .populate('puja', 'name category image')
      .sort({ createdAt: -1 })
      .limit(10);

    // Response data
    res.status(200).json({
      success: true,
      message: 'Dashboard data fetched successfully',
      data: {
        panditInfo: {
          _id: pandit._id,
          displayName: pandit.displayName,
          profileImage: pandit.profileImage,
          specialization: pandit.specialization,
          experience: pandit.experience,
          isVerified: pandit.isVerified,
          isAvailable: pandit.availability?.isAvailable
        },
        stats: {
          totalBookings,
          pendingBookings,
          completedBookings,
          totalEarnings: Math.round(totalEarnings),
          totalBalance: Math.round(totalBalance),
          rating: {
            average: parseFloat(rating.toFixed(1)),
            count: ratingCount
          }
        },
        recentBookings
      }
    });

  } catch (error) {
    console.error('Get Pandit Dashboard Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching dashboard data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all bookings for pandit
// @route   GET /api/pandit/bookings
// @access  Private (Pandit only)
const getPanditBookings = async (req, res) => {
  try {
    // Find pandit profile
    const pandit = await Pandit.findOne({ user: req.user.id });

    if (!pandit) {
      return res.status(404).json({
        success: false,
        message: 'Pandit profile not found'
      });
    }

    // Query parameters for filtering
    const { status, startDate, endDate, page = 1, limit = 10 } = req.query;

    // Build query
    const query = { pandit: pandit._id };

    // Filter by status if provided
    if (status) {
      query.status = status;
    }

    // Filter by date range if provided
    if (startDate || endDate) {
      query['bookingDetails.date'] = {};
      if (startDate) {
        query['bookingDetails.date'].$gte = new Date(startDate);
      }
      if (endDate) {
        query['bookingDetails.date'].$lte = new Date(endDate);
      }
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get bookings with pagination
    const bookings = await Booking.find(query)
      .populate('user', 'fullName phone email profileImage')
      .populate('puja', 'name category type image price duration')
      .populate({
        path: 'samagri.selected.item',
        select: 'name price image'
      })
      .sort({ 'bookingDetails.date': -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalBookings = await Booking.countDocuments(query);
    const totalPages = Math.ceil(totalBookings / parseInt(limit));

    res.status(200).json({
      success: true,
      message: 'Pandit bookings retrieved successfully',
      data: {
        bookings,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalBookings,
          limit: parseInt(limit),
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('Get Pandit Bookings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving pandit bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single booking details for pandit
// @route   GET /api/pandit/bookings/:id
// @access  Private (Pandit only)
const getPanditBookingById = async (req, res) => {
  try {
    // Find pandit profile
    const pandit = await Pandit.findOne({ user: req.user.id });

    if (!pandit) {
      return res.status(404).json({
        success: false,
        message: 'Pandit profile not found'
      });
    }

    // Find booking
    const booking = await Booking.findOne({
      _id: req.params.id,
      pandit: pandit._id
    })
      .populate('user', 'fullName phone email profileImage')
      .populate('puja', 'name category type image price duration description')
      .populate({
        path: 'samagri.selected.item',
        select: 'name price image description'
      });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or you do not have permission to view it'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Booking details retrieved successfully',
      data: { booking }
    });

  } catch (error) {
    console.error('Get Pandit Booking By ID Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving booking details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update booking status by pandit
// @route   PUT /api/pandit/bookings/:id/status
// @access  Private (Pandit only)
const updateBookingStatus = async (req, res) => {
  try {
    // Find pandit profile
    const pandit = await Pandit.findOne({ user: req.user.id });

    if (!pandit) {
      return res.status(404).json({
        success: false,
        message: 'Pandit profile not found'
      });
    }

    const { status } = req.body;

    // Validate status
    const validStatuses = ['confirmed', 'in-progress', 'completed', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Find booking
    const booking = await Booking.findOne({
      _id: req.params.id,
      pandit: pandit._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or you do not have permission to update it'
      });
    }

    // Update status and timeline
    booking.status = status;
    booking.updatedAt = Date.now();

    // Update timeline based on status
    switch (status) {
      case 'confirmed':
        booking.timeline.confirmedAt = Date.now();
        break;
      case 'in-progress':
        booking.timeline.startedAt = Date.now();
        break;
      case 'completed':
        booking.timeline.completedAt = Date.now();
        break;
      case 'cancelled':
        booking.timeline.cancelledAt = Date.now();
        break;
    }

    await booking.save();

    // Populate the updated booking
    await booking.populate('user', 'fullName phone email');
    await booking.populate('puja', 'name category image');

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${status}`,
      data: { booking }
    });

  } catch (error) {
    console.error('Update Booking Status Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating booking status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getPanditProfile,
  updatePanditProfile,
  createPanditProfile,
  getPanditPopularPoojas,
  createPanditPopularPooja,
  updatePanditPopularPooja,
  deletePanditPopularPooja,
  getPanditPujas,
  createPanditPuja,
  updatePanditPuja,
  deletePanditPuja,
  getPanditServices,
  createPanditService,
  updatePanditService,
  deletePanditService,
  getPanditDashboard,
  getPanditBookings,
  getPanditBookingById,
  updateBookingStatus
};