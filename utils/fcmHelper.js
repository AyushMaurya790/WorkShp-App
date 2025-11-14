const { getMessaging } = require('../config/firebase');

/**
 * ✅ Send FCM notification to a single device
 * @param {String} fcmToken - Device FCM token
 * @param {Object} notification - { title, body, imageUrl }
 * @param {Object} data - Additional data payload (optional)
 */
const sendFCMToDevice = async (fcmToken, notification, data = {}) => {
  try {
    if (!fcmToken) {
      console.warn('⚠️  No FCM token provided');
      return { success: false, message: 'No FCM token' };
    }

    const messaging = getMessaging();
    if (!messaging) {
      console.warn('⚠️  Firebase not initialized. FCM notification skipped.');
      return { success: false, message: 'Firebase not initialized' };
    }

    const message = {
      token: fcmToken,
      notification: {
        title: notification.title,
        body: notification.body,
      },
      data: data,
      android: {
        priority: 'high',
        notification: {
          sound: 'default',
          channelId: 'default'
        }
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1
          }
        }
      }
    };

    // Add image if provided
    if (notification.imageUrl) {
      message.notification.imageUrl = notification.imageUrl;
    }

    const response = await messaging.send(message);
    console.log('✅ FCM sent successfully:', response);
    
    return { success: true, messageId: response };
  } catch (error) {
    console.error('❌ FCM send error:', error.message);
    
    // Handle invalid token
    if (error.code === 'messaging/invalid-registration-token' || 
        error.code === 'messaging/registration-token-not-registered') {
      return { success: false, invalidToken: true, message: error.message };
    }
    
    return { success: false, message: error.message };
  }
};

/**
 * ✅ Send FCM notification to multiple devices
 * @param {Array} fcmTokens - Array of FCM tokens
 * @param {Object} notification - { title, body, imageUrl }
 * @param {Object} data - Additional data payload (optional)
 */
const sendFCMToMultipleDevices = async (fcmTokens, notification, data = {}) => {
  try {
    if (!fcmTokens || fcmTokens.length === 0) {
      console.warn('⚠️  No FCM tokens provided');
      return { success: false, message: 'No FCM tokens' };
    }

    const messaging = getMessaging();
    if (!messaging) {
      console.warn('⚠️  Firebase not initialized. FCM notifications skipped.');
      return { success: false, message: 'Firebase not initialized' };
    }

    // Filter out null/undefined tokens
    const validTokens = fcmTokens.filter(token => token && token.trim());
    
    if (validTokens.length === 0) {
      return { success: false, message: 'No valid FCM tokens' };
    }

    const message = {
      notification: {
        title: notification.title,
        body: notification.body,
      },
      data: data,
      android: {
        priority: 'high',
        notification: {
          sound: 'default',
          channelId: 'default'
        }
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1
          }
        }
      },
      tokens: validTokens
    };

    // Add image if provided
    if (notification.imageUrl) {
      message.notification.imageUrl = notification.imageUrl;
    }

    const response = await messaging.sendEachForMulticast(message);
    
    console.log(`✅ FCM sent to ${response.successCount}/${validTokens.length} devices`);
    
    if (response.failureCount > 0) {
      console.warn(`⚠️  ${response.failureCount} FCM notifications failed`);
      
      // Log failed tokens for cleanup
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          console.error(`Failed token: ${validTokens[idx]} - ${resp.error?.message}`);
        }
      });
    }
    
    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
      responses: response.responses
    };
  } catch (error) {
    console.error('❌ FCM multicast error:', error.message);
    return { success: false, message: error.message };
  }
};

/**
 * ✅ Send FCM notification to a topic
 * @param {String} topic - Topic name
 * @param {Object} notification - { title, body, imageUrl }
 * @param {Object} data - Additional data payload (optional)
 */
const sendFCMToTopic = async (topic, notification, data = {}) => {
  try {
    const messaging = getMessaging();
    if (!messaging) {
      console.warn('⚠️  Firebase not initialized. FCM notification skipped.');
      return { success: false, message: 'Firebase not initialized' };
    }

    const message = {
      topic: topic,
      notification: {
        title: notification.title,
        body: notification.body,
      },
      data: data,
      android: {
        priority: 'high',
        notification: {
          sound: 'default',
          channelId: 'default'
        }
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1
          }
        }
      }
    };

    // Add image if provided
    if (notification.imageUrl) {
      message.notification.imageUrl = notification.imageUrl;
    }

    const response = await messaging.send(message);
    console.log('✅ FCM sent to topic successfully:', response);
    
    return { success: true, messageId: response };
  } catch (error) {
    console.error('❌ FCM topic send error:', error.message);
    return { success: false, message: error.message };
  }
};

module.exports = {
  sendFCMToDevice,
  sendFCMToMultipleDevices,
  sendFCMToTopic
};
