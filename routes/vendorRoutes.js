const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

const {
  getVendorData,

  getPopularPoojas,
  createPopularPooja,
  updatePopularPooja,
  deletePopularPooja,

  getPujas,
  createPuja,
  updatePuja,
  deletePuja,

  getServices,
  createService,
  updateService,
  deleteService,

  getCaterings,
  createCatering,
  updateCatering,
  deleteCatering,

  getDecorations,
  createDecoration,
  updateDecoration,
  deleteDecoration,

  getVenues,
  createVenue,
  updateVenue,
  deleteVenue,

  getSamagris,
  createSamagri,
  updateSamagri,
  deleteSamagri
} = require('../controllers/vendorController');

// ✅ Vendor Data (JWT Based)
router.get('/', protect, getVendorData);

// ✅ Popular Poojas
router.get('/popular-poojas', protect, getPopularPoojas);
router.post('/popular-poojas', protect, createPopularPooja);
router.put('/popular-poojas/:id', protect, updatePopularPooja);
router.delete('/popular-poojas/:id', protect, deletePopularPooja);

// ✅ Pujas
router.get('/pujas', protect, getPujas);
router.post('/pujas', protect, createPuja);
router.put('/pujas/:id', protect, updatePuja);
router.delete('/pujas/:id', protect, deletePuja);

// ✅ Services
router.get('/services', protect, getServices);
router.post('/services', protect, createService);
router.put('/services/:id', protect, updateService);
router.delete('/services/:id', protect, deleteService);

// ✅ Catering
router.get('/catering', protect, getCaterings);
router.post('/catering', protect, createCatering);
router.put('/catering/:id', protect, updateCatering);
router.delete('/catering/:id', protect, deleteCatering);

// ✅ Decorations
router.get('/decorations', protect, getDecorations);
router.post('/decorations', protect, createDecoration);
router.put('/decorations/:id', protect, updateDecoration);
router.delete('/decorations/:id', protect, deleteDecoration);

// ✅ Venues
router.get('/venues', protect, getVenues);
router.post('/venues', protect, createVenue);
router.put('/venues/:id', protect, updateVenue);
router.delete('/venues/:id', protect, deleteVenue);

// ✅ Samagri
router.get('/samagri', protect, getSamagris);
router.post('/samagri', protect, createSamagri);
router.put('/samagri/:id', protect, updateSamagri);
router.delete('/samagri/:id', protect, deleteSamagri);

module.exports = router;
