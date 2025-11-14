const express = require('express');
const router = express.Router();

const { protect, authorize } = require('../middleware/auth');
const {
  sendNotificationToAll,
  sendNotificationToUser,
  getNotifications,
  markAsRead,
  updateFCMToken,
  removeFCMToken
} = require('../controllers/notificationController');

// ✅ Send to all users
router.post('/send', protect, authorize('admin'), sendNotificationToAll);

// ✅ Send to specific user
router.post('/send-to-user', protect, authorize('admin'), sendNotificationToUser);

// ✅ Get all user notifications
router.get('/', protect, getNotifications);

// ✅ Mark as read
router.put('/:id/read', protect, markAsRead);

// ✅ Update FCM token
router.post('/fcm-token', protect, updateFCMToken);

// ✅ Remove FCM token
router.delete('/fcm-token', protect, removeFCMToken);

module.exports = router;
