const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const { protect } = require('../middleware/auth');
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  getCartSummary
} = require('../controllers/cartController');

// Validation rules for adding to cart
const addToCartValidation = [
  body('itemType')
    .isIn(['puja', 'popularPooja', 'service', 'decoration', 'catering', 'venue', 'samagri', 'video'])
    .withMessage('Invalid item type'),
  body('itemId')
    .notEmpty()
    .withMessage('Item ID is required')
    .isMongoId()
    .withMessage('Invalid item ID'),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('name')
    .notEmpty()
    .withMessage('Item name is required')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Name must be between 2 and 200 characters'),
  body('image')
    .optional()
    .trim(),
  body('scheduledDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
];

// ✅ Get user cart
router.get('/', protect, getCart);

// ✅ Get cart summary (count and total)
router.get('/summary', protect, getCartSummary);

// ✅ Add item to cart
router.post('/add', protect, addToCartValidation, addToCart);

// ✅ Update cart item
router.put('/update/:itemId', protect, updateCartItem);

// ✅ Remove item from cart
router.delete('/remove/:itemId', protect, removeFromCart);

// ✅ Clear entire cart
router.delete('/clear', protect, clearCart);

module.exports = router;
