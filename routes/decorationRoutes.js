const express = require('express');
const router = express.Router();
const {
  getAllDecorations,
  getByCategory,
  createDecoration,
  updateDecoration,
  deleteDecoration
} = require('../controllers/decorationController');

router.get('/', getAllDecorations);
router.get('/category/:category', getByCategory);
router.post('/', createDecoration);
router.put('/:id', updateDecoration);
router.delete('/:id', deleteDecoration);

module.exports = router;
