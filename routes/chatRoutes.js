const express = require('express');
const router = express.Router();
const { upload } = require('../middleware/upload');
const { 
  sendMessage, 
  getChatHistory, 
  getConversations, 
  deleteMessage, 
  uploadMedia,
  getMessages,
  updateLastSeen,
  getLastSeen
} = require('../controllers/chatController');

// Send message
router.post('/send', sendMessage);

// Get chat history between two users
router.get('/history/:u1/:u2', getChatHistory);

// Get all conversations for a user (inbox)
router.get('/conversations/:uid', getConversations);

// Delete a message
router.delete('/delete/:message_id', deleteMessage);

// Upload media (image/audio)
router.post('/upload', upload.single('media'), uploadMedia);

// Update last seen timestamp
router.post('/last-seen', updateLastSeen);

// Get user's last seen status
router.get('/last-seen/:userId', getLastSeen);

// Legacy route for backward compatibility
router.get('/get', getMessages);

module.exports = router;
