const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendFCMToMultipleDevices, sendFCMToDevice } = require('../utils/fcmHelper');

// ✅ Send notification to all users
exports.sendNotificationToAll = async (req, res) => {
  try {
    const { title, message, image } = req.body;

    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required' });
    }

    // Get total users count
    const totalUsers = await User.countDocuments();

    const notification = await Notification.create({
      title,
      message,
      image,
      createdBy: req.user.id,
      audience: 'all'
    });

    // ✅ Send FCM to all users with FCM tokens
    const usersWithTokens = await User.find({ fcmToken: { $exists: true, $ne: null } }).select('fcmToken fullName phone');
    
    let fcmResult = { successCount: 0, failureCount: 0 };
    
    if (usersWithTokens.length > 0) {
      const fcmTokens = usersWithTokens.map(user => user.fcmToken);
      
      fcmResult = await sendFCMToMultipleDevices(
        fcmTokens,
        {
          title: title,
          body: message,
          imageUrl: image || undefined
        },
        {
          notificationId: notification._id.toString(),
          type: 'general',
          audience: 'all'
        }
      );

      console.log(`📱 FCM sent to ${fcmResult.successCount || 0} devices out of ${usersWithTokens.length} users with FCM tokens`);
    }

    res.status(201).json({
      success: true,
      message: 'Notification sent to all users',
      data: notification,
      statistics: {
        totalUsers: totalUsers,
        usersWithFCMToken: usersWithTokens.length,
        usersWithoutFCMToken: totalUsers - usersWithTokens.length,
        fcmNotificationsSent: fcmResult.successCount || 0,
        fcmNotificationsFailed: fcmResult.failureCount || 0
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// ✅ Send notification to one specific user
exports.sendNotificationToUser = async (req, res) => {
  try {
    const { title, message, image, userId } = req.body;

    if (!title || !message || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Title, message and userId are required'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const notification = await Notification.create({
      title,
      message,
      image,
      createdBy: req.user.id,
      audience: 'specific',
      receiver: userId
    });

    // ✅ Send FCM notification if user has FCM token
    if (user.fcmToken) {
      const fcmResult = await sendFCMToDevice(
        user.fcmToken,
        {
          title: title,
          body: message,
          imageUrl: image || undefined
        },
        {
          notificationId: notification._id.toString(),
          type: 'personal',
          userId: userId.toString()
        }
      );

      if (fcmResult.success) {
        console.log(`📱 FCM sent to user: ${user.fullName || user.phone}`);
      } else if (fcmResult.invalidToken) {
        // Clear invalid FCM token
        user.fcmToken = null;
        await user.save();
        console.warn(`🗑️  Cleared invalid FCM token for user: ${userId}`);
      }
    }

    res.status(201).json({
      success: true,
      message: `Notification sent to user ${user.fullName || user.email}`,
      data: notification
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// ✅ Get all notifications (user-wise)
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { audience: 'all' },
        { receiver: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// ✅ Mark notification as read
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    if (!notification.readBy.includes(req.user.id)) {
      notification.readBy.push(req.user.id);
      await notification.save();
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// ✅ Update user's FCM token
exports.updateFCMToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({
        success: false,
        message: 'FCM token is required'
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.fcmToken = fcmToken;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'FCM token updated successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// ✅ Remove user's FCM token (logout or disable notifications)
exports.removeFCMToken = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.fcmToken = null;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'FCM token removed successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
