const express = require('express');
const {
  getPopularPoojas,
  getPopularPoojaById,
  createPopularPooja,
  updatePopularPooja,
  deletePopularPooja,
  restorePopularPooja,
  getFeaturedPopularPoojas,
  getPopularPoojasByCategory,
  seedPopularPoojas
} = require('../controllers/popularPoojaController');

const { protect, authorize } = require('../middleware/auth');
const { validateCreatePopularPooja, validateUpdatePopularPooja } = require('../middleware/validation');
const { parseFormData } = require('../middleware/upload');
const { preprocessPopularPoojaFormData } = require('../middleware/popularPoojaPreprocessor');

const router = express.Router();

// @route   GET /api/popular-poojas/featured
// @desc    Get featured popular poojas for homepage
// @access  Public
router.get('/featured', getFeaturedPopularPoojas);

// @route   GET /api/popular-poojas/category/:category
// @desc    Get popular poojas by category
// @access  Public
router.get('/category/:category', getPopularPoojasByCategory);

// @route   POST /api/popular-poojas/seed
// @desc    Seed popular poojas data
// @access  Private (Admin only)
router.post('/seed', protect, authorize('admin'), seedPopularPoojas);

// @route   GET /api/popular-poojas
// @desc    Get all popular poojas with filtering, sorting, pagination
// @access  Public
router.get('/', getPopularPoojas);

// @route   GET /api/popular-poojas/:id
// @desc    Get single popular pooja by ID
// @access  Public
router.get('/:id', getPopularPoojaById);

// @route   POST /api/popular-poojas
// @desc    Create new popular pooja
// @access  Private (Admin only)
router.post('/', parseFormData, preprocessPopularPoojaFormData, protect, authorize('admin'), validateCreatePopularPooja, createPopularPooja);

// @route   PUT /api/popular-poojas/:id
// @desc    Update popular pooja
// @access  Private (Admin only)
router.put('/:id', parseFormData, preprocessPopularPoojaFormData, protect, authorize('admin'), validateUpdatePopularPooja, updatePopularPooja);

// @route   DELETE /api/popular-poojas/:id
// @desc    Delete popular pooja (soft delete or hard delete with ?permanent=true)
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('admin'), deletePopularPooja);

// @route   PATCH /api/popular-poojas/:id/restore
// @desc    Restore soft-deleted popular pooja
// @access  Private (Admin only)
router.patch('/:id/restore', protect, authorize('admin'), restorePopularPooja);

module.exports = router;