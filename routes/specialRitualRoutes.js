const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

const {
  getAllSpecialRituals,
  getSpecialRitualById,
  getVendorSpecialRituals,
  createSpecialRitual,
  updateSpecialRitual,
  deleteSpecialRitual,
  getFeaturedSpecialRituals,
  getSpecialRitualsByCategory
} = require('../controllers/specialRitualController');

// ✅ Public Routes
router.get('/', getAllSpecialRituals);
router.get('/featured', getFeaturedSpecialRituals);
router.get('/category/:category', getSpecialRitualsByCategory);
router.get('/:id', getSpecialRitualById);

// ✅ Protected Vendor Routes
router.get('/vendor/my-rituals', protect, getVendorSpecialRituals);
router.post('/vendor/create', protect, createSpecialRitual);
router.put('/vendor/:id', protect, updateSpecialRitual);
router.delete('/vendor/:id', protect, deleteSpecialRitual);

module.exports = router;
