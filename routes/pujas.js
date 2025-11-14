const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/pujaController');
const { protect, authorize } = require('../middleware/auth');
const { validateCreatePuja, validateUpdatePuja } = require('../middleware/validation');
const { parseFormData } = require('../middleware/upload');
const { preprocessFormData } = require('../middleware/preprocessor');
const Puja = require('../models/Puja'); // Import Puja model for the /all endpoint

// Public routes
router.get('/search', searchPujas);
router.get('/popular', getPopularPujas);
router.get('/homepage/popular', getHomepagePopularPujas);
router.get('/categories/stats', getPujaCategoriesStats);
router.get('/category/:category', getPujasByCategory);
router.get('/', getAllPujas);
router.get('/all', async (req, res) => {
  try {
    const pujas = await Puja.find({}).populate('createdBy', 'fullName email');
    res.status(200).json({
      success: true,
      count: pujas.length,
      data: pujas
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
});
router.get('/:id', getPujaById);

// Protected routes
router.post('/', parseFormData, preprocessFormData, protect, authorize('admin', 'pandit'), validateCreatePuja, createPuja);
router.put('/:id', parseFormData, preprocessFormData, protect, validateUpdatePuja, updatePuja);
router.delete('/:id', protect, deletePuja);

// Admin only routes
router.post('/seed', protect, authorize('admin'), seedPujas);

module.exports = router;