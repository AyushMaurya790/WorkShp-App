const express = require('express');
const {
  createOrder,
  verifyPayment,
  cancelPayment,
  getPaymentById,
  processRefund,
  getAllPayments,
  getPaymentStats,
  createPayment,
  updatePaymentStatus,
  getRevenueTrend,
  getPaymentMethods,
  getAllPaymentsIncludingPending,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

// Create a new order (Razorpay)
router.post('/order', createOrder);

// Verify payment (Razorpay)
router.post('/verify', verifyPayment);

// Cancel payment (Razorpay)
router.post('/cancel', cancelPayment);

// Admin-only routes (these need to be defined BEFORE dynamic routes)
router.post('/refund', authorize('admin'), processRefund);
router.get('/', authorize('admin'), getAllPayments);
router.get('/all', authorize('admin'), getAllPaymentsIncludingPending);
router.get('/stats', authorize('admin'), getPaymentStats);
router.post('/', authorize('admin'), createPayment);
router.put('/:id/status', authorize('admin'), updatePaymentStatus);
router.get('/stats/revenue', authorize('admin'), getRevenueTrend);
router.get('/stats/methods', authorize('admin'), getPaymentMethods);

// Get payment by order ID (this should be last to avoid conflicts)
router.get('/:orderId', getPaymentById);

// Get all payments 

module.exports = router;