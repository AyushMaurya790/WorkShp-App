const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  // User Controllers
  userSubscribe,
  getMySubscriptions,
  userCancelSubscription,
  userDeleteSubscription,
  userUpdateSubscription,
  getAvailablePlans,
  // Admin Controllers
  createSubscription,
  getUserSubscriptions,
  cancelSubscription,
  deleteSubscription
} = require('../controllers/subscriptionController');

// ✅ User Routes
router.get('/plans', protect, getAvailablePlans); // Get all available plans
router.post('/subscribe', protect, userSubscribe); // Subscribe to a plan
router.get('/', protect, getMySubscriptions); // Get my subscriptions
router.put('/:id/cancel', protect, userCancelSubscription); // Cancel my subscription
router.delete('/:id', protect, userDeleteSubscription); // Delete my subscription
router.put('/:id', protect, userUpdateSubscription); // Renew/update subscription

// ✅ Admin Routes
router.post('/admin/create', protect, createSubscription); // Create subscription plan
router.get('/admin/all', protect, getUserSubscriptions); // Get all subscriptions
router.put('/admin/:id/cancel', protect, cancelSubscription); // Cancel any subscription
router.delete('/admin/:id', protect, deleteSubscription); // Delete any subscription
router.put('/admin/:id', protect, userUpdateSubscription); // Renew/update subscription

module.exports = router;
