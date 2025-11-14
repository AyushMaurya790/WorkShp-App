const express = require('express');
const router = express.Router();
const {
  getVenues,
  getVenuesByCategory,
  createVenue,
  getVenueById,
  updateVenue,
  deleteVenue,
} = require('../controllers/venueController');

router.get('/', getVenues);
router.get('/category/:category', getVenuesByCategory);
router.post('/', createVenue);
router.get('/:id', getVenueById);
router.put('/:id', updateVenue);
router.delete('/:id', deleteVenue);

module.exports = router;
