const express = require('express');
const router = express.Router();
const {
  createHighlight,
  getAllHighlights,
  getHighlightById,
  toggleLike,
  deleteHighlight
} = require('../controllers/spiritualHighlightController');

// Routes
router.post('/', createHighlight);           // Create highlight
router.get('/', getAllHighlights);           // Get all
router.get('/:id', getHighlightById);        // Get by ID
router.put('/:id/like', toggleLike);         // Like / Unlike
router.delete('/:id', deleteHighlight);      // Delete

module.exports = router;
