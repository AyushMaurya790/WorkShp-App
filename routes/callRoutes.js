const express = require('express');
const router = express.Router();
const { startCall, updateCallStatus, getUserCalls } = require('../controllers/callController');

// Start a call
router.post('/start', startCall);

// Update call status
router.put('/update/:id', updateCallStatus);

// Get user call history
router.get('/user/:userId', getUserCalls);

module.exports = router;
