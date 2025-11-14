const express = require('express');
const router = express.Router();
const { createReport, getAllReports, deleteReport } = require('../controllers/reportController');

// Create a report
router.post('/create', createReport);

// Get all reports
router.get('/all', getAllReports);

// Delete a report
router.delete('/:id', deleteReport);

module.exports = router;
