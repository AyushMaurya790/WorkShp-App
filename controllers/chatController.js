const Chat = require('../models/Chat');
const { getStorageBucket } = require('../config/firebase');
const { emitChatMessage } = require('../socket/socketHandler');

// Send a message (text or media)
exports.sendMessage = async (req, res) => {
  try {
    const { sender, receiver, message, messageType, mediaUrl } = req.body;

    if (!sender || !receiver) {
      return res.status(400).json({ 
        success: false, 
        message: 'Sender and receiver are required' 
      });
    }

    if (!message && !mediaUrl) {
      return res.status(400).json({ 
        success: false, 
        message: 'Message or media is required' 
      });
    }

    const chat = await Chat.create({
      sender,
      receiver,
      message: message || '',
      messageType: messageType || 'text',
      mediaUrl: mediaUrl || null
    });

    const populatedChat = await Chat.findById(chat._id)
      .populate('sender', 'fullName email phone profileImage')
      .populate('receiver', 'fullName email phone profileImage');

    // Emit message via Socket.IO for real-time delivery
    emitChatMessage(sender, receiver, populatedChat);

    res.status(201).json({ 
      success: true, 
      data: populatedChat,
      message: 'Message sent successfully'
    });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ 
      success: false, 
      message: err.message 
    });
  }
};

// Get chat history between two users
exports.getChatHistory = async (req, res) => {
  try {
    const { u1, u2 } = req.params;

    if (!u1 || !u2) {
      return res.status(400).json({ 
        success: false, 
        message: 'Dono user IDs required hai' 
      });
    }

    const messages = await Chat.find({
      $or: [
        { sender: u1, receiver: u2, isDeleted: false },
        { sender: u2, receiver: u1, isDeleted: false }
      ]
    })
    .populate('sender', 'name email phone profileImage')
    .populate('receiver', 'name email phone profileImage')
    .sort({ timestamp: 1 });

    res.status(200).json({ 
      success: true, 
      count: messages.length,
      data: messages 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get all conversations for a user (inbox/chat list)
exports.getConversations = async (req, res) => {
  try {
    const { uid } = req.params;

    if (!uid) {
      return res.status(400).json({ 
        success: false, 
        message: 'User ID required hai' 
      });
    }

    // Get all messages where user is sender or receiver
    const messages = await Chat.find({
      $or: [{ sender: uid }, { receiver: uid }],
      isDeleted: false
    })
    .populate('sender', 'name email phone profileImage')
    .populate('receiver', 'name email phone profileImage')
    .sort({ timestamp: -1 });

    // Create a map of conversations with last message
    const conversationsMap = new Map();

    messages.forEach(msg => {
      const otherUserId = msg.sender._id.toString() === uid ? 
        msg.receiver._id.toString() : msg.sender._id.toString();
      
      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          user: msg.sender._id.toString() === uid ? msg.receiver : msg.sender,
          lastMessage: msg.message || (msg.messageType === 'image' ? '📷 Image' : '🎵 Audio'),
          lastMessageType: msg.messageType,
          timestamp: msg.timestamp,
          unreadCount: 0 // You can implement unread logic later
        });
      }
    });

    const conversations = Array.from(conversationsMap.values());

    res.status(200).json({ 
      success: true, 
      count: conversations.length,
      data: conversations 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Delete a message
exports.deleteMessage = async (req, res) => {
  try {
    const { message_id } = req.params;

    if (!message_id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Message ID required hai' 
      });
    }

    const message = await Chat.findById(message_id);

    if (!message) {
      return res.status(404).json({ 
        success: false, 
        message: 'Message nahi mila' 
      });
    }

    // Soft delete
    message.isDeleted = true;
    await message.save();

    res.status(200).json({ 
      success: true, 
      message: 'Message delete ho gaya' 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Upload media (image/audio) to Firebase or use Cloudinary as fallback
exports.uploadMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'File is required' 
      });
    }

    const file = req.file;
    const fileName = `chat-media/${Date.now()}-${file.originalname}`;

    // Try Firebase Storage first
    try {
      const bucket = getStorageBucket();
      
      if (bucket) {
        // Test if bucket exists by trying to get its metadata
        try {
          await bucket.getMetadata();
          
          // Bucket exists, proceed with upload
          const fileUpload = bucket.file(fileName);

          const stream = fileUpload.createWriteStream({
            metadata: {
              contentType: file.mimetype,
            },
          });

          return new Promise((resolve, reject) => {
            stream.on('error', (err) => {
              console.error('Firebase upload error:', err);
              reject(err);
            });

            stream.on('finish', async () => {
              try {
                // Make the file public
                await fileUpload.makePublic();
                const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;

                res.status(200).json({ 
                  success: true, 
                  mediaUrl: publicUrl,
                  messageType: file.mimetype.startsWith('image/') ? 'image' : 'audio',
                  storageType: 'firebase'
                });
                resolve();
              } catch (err) {
                console.error('Error making file public:', err);
                reject(err);
              }
            });

            stream.end(file.buffer);
          });
        } catch (bucketError) {
          console.warn('Firebase Storage bucket not accessible:', bucketError.message);
          // Fall through to local storage
        }
      }
    } catch (firebaseError) {
      console.warn('Firebase Storage error, using fallback:', firebaseError.message);
    }

    // Fallback: Use local storage with base64 encoding
    console.log('Using base64 fallback for media upload');
    const base64Data = file.buffer.toString('base64');
    const mediaUrl = `data:${file.mimetype};base64,${base64Data}`;

    res.status(200).json({ 
      success: true, 
      mediaUrl: mediaUrl,
      messageType: file.mimetype.startsWith('image/') ? 'image' : 
                   file.mimetype.startsWith('audio/') ? 'audio' :
                   file.mimetype.startsWith('video/') ? 'video' : 'document',
      storageType: 'base64',
      warning: 'Firebase Storage not available, using base64 encoding. For production, configure Firebase Storage bucket.'
    });

  } catch (err) {
    console.error('Upload media error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to upload media',
      error: err.message 
    });
  }
};

// Legacy method for backward compatibility
exports.getMessages = async (req, res) => {
  try {
    const { sender, receiver } = req.query;
    const messages = await Chat.find({
      $or: [
        { sender, receiver, isDeleted: false },
        { sender: receiver, receiver: sender, isDeleted: false }
      ]
    }).sort({ timestamp: 1 });

    res.status(200).json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update user's last seen timestamp
exports.updateLastSeen = async (req, res) => {
  try {
    const { userId, isOnline } = req.body;

    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'User ID is required' 
      });
    }

    const User = require('../models/User');
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Update last seen and online status
    user.lastSeen = new Date();
    user.isOnline = isOnline !== undefined ? isOnline : true;
    await user.save();

    res.status(200).json({ 
      success: true, 
      message: 'Last seen updated successfully',
      data: {
        userId: user._id,
        lastSeen: user.lastSeen,
        isOnline: user.isOnline
      }
    });
  } catch (err) {
    console.error('Update last seen error:', err);
    res.status(500).json({ 
      success: false, 
      message: err.message 
    });
  }
};

// Get user's last seen status
exports.getLastSeen = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'User ID is required' 
      });
    }

    const User = require('../models/User');
    const user = await User.findById(userId).select('fullName lastSeen isOnline');

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Calculate time ago
    const now = new Date();
    const lastSeenDate = new Date(user.lastSeen);
    const diffMs = now - lastSeenDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    let lastSeenText = 'Just now';
    if (user.isOnline) {
      lastSeenText = 'Online';
    } else if (diffMins < 1) {
      lastSeenText = 'Just now';
    } else if (diffMins < 60) {
      lastSeenText = `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      lastSeenText = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      lastSeenText = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
      lastSeenText = lastSeenDate.toLocaleDateString();
    }

    res.status(200).json({ 
      success: true, 
      data: {
        userId: user._id,
        fullName: user.fullName,
        lastSeen: user.lastSeen,
        isOnline: user.isOnline,
        lastSeenText: lastSeenText
      }
    });
  } catch (err) {
    console.error('Get last seen error:', err);
    res.status(500).json({ 
      success: false, 
      message: err.message 
    });
  }
};
