const express = require('express');
const router = express.Router();
const { startVideo, endVideo, getUserVideos } = require('../controllers/videoController');

// Start a video session
router.post('/start', startVideo);

// End a video session
router.put('/end/:id', endVideo);

// Get user video history
router.get('/user/:userId', getUserVideos);

module.exports = router;
