// routes/samagriRoutes.js
const express = require('express');
const router = express.Router();
const samagriController = require('../controllers/samagriController');

// optional: auth middleware placeholder
// const { protect, admin } = require('../middleware/auth');

router.route('/')
  .get(samagriController.getSamagris)        // list + filter + pagination
  .post(samagriController.createSamagri);    // create new

router.route('/:id')
  .get(samagriController.getSamagriById)     // get one
  .put(samagriController.updateSamagri)      // update
  .delete(samagriController.deleteSamagri);  // delete

router.route('/:id/toggle-favorite')
  .post(samagriController.toggleFavorite);   // toggle favorite

module.exports = router;
