const express = require('express');
const router = express.Router();
const {
  getAllCatering,
  getCateringByCategory,
  createCatering,
  updateCatering,
  deleteCatering
} = require('../controllers/cateringController');

router.get('/', getAllCatering);
router.get('/category/:category', getCateringByCategory);
router.post('/', createCatering);
router.put('/:id', updateCatering);
router.delete('/:id', deleteCatering);

module.exports = router;
