const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/panditController');
const { protect, authorize } = require('../middleware/auth');
const { parseFormData } = require('../middleware/upload');
const autoCreatePanditProfile = require('../middleware/autoCreatePanditProfile');

// All routes are protected and only accessible by pandits
router.use(protect);
router.use(authorize('pandit'));

// Dashboard route (before autoCreatePanditProfile middleware)
router.get('/dashboard', getPanditDashboard);

// Profile routes
router.route('/profile')
  .get(getPanditProfile)
  .post(createPanditProfile)
  .put(updatePanditProfile);

// Auto-create pandit profile if it doesn't exist (for routes below)
router.use(autoCreatePanditProfile);

// Popular Poojas routes
router.route('/popular-poojas')
  .get(getPanditPopularPoojas)
  .post(createPanditPopularPooja);

router.route('/popular-poojas/:id')
  .put(updatePanditPopularPooja)
  .delete(deletePanditPopularPooja);

// Pujas routes
router.route('/pujas')
  .get(getPanditPujas)
  .post(createPanditPuja);

router.route('/pujas/:id')
  .put(updatePanditPuja)
  .delete(deletePanditPuja);

// Services routes
router.route('/services')
  .get(getPanditServices)
  .post(createPanditService);

router.route('/services/:id')
  .put(updatePanditService)
  .delete(deletePanditService);

// Bookings routes
router.route('/bookings')
  .get(getPanditBookings);

router.route('/bookings/:id')
  .get(getPanditBookingById);

router.route('/bookings/:id/status')
  .put(updateBookingStatus);

module.exports = router;