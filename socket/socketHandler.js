const { Server } = require('socket.io');
const Chat = require('../models/Chat');

let io;
const connectedUsers = new Map(); // userId → socketId store
const typingUsers = new Map(); // roomId → Set of typing userIds

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('🟢 User connected:', socket.id);

    // 🔹 When user joins (store their ID)
    socket.on('registerUser', (userId) => {
      if (userId) {
        connectedUsers.set(userId, socket.id);
        socket.userId = userId; // Store userId on socket
        socket.join(userId); // join personal room
        console.log(`✅ User registered: ${userId} (${socket.id})`);
        
        // Broadcast user online status
        socket.broadcast.emit('userOnline', { userId, socketId: socket.id });
      }
    });

    // 🔹 Join chat room (for private conversations)
    socket.on('joinChatRoom', ({ userId, otherUserId }) => {
      const roomId = [userId, otherUserId].sort().join('-');
      socket.join(roomId);
      console.log(`💬 User ${userId} joined room: ${roomId}`);
    });

    // 🔹 Leave chat room
    socket.on('leaveChatRoom', ({ userId, otherUserId }) => {
      const roomId = [userId, otherUserId].sort().join('-');
      socket.leave(roomId);
      console.log(`👋 User ${userId} left room: ${roomId}`);
    });

    // 🔹 Send message (real-time)
    socket.on('sendMessage', async (data) => {
      try {
        const { sender, receiver, message, messageType, mediaUrl } = data;
        
        // Save message to database
        const chat = await Chat.create({
          sender,
          receiver,
          message: message || '',
          messageType: messageType || 'text',
          mediaUrl: mediaUrl || null
        });

        // Populate sender and receiver info
        const populatedChat = await Chat.findById(chat._id)
          .populate('sender', 'fullName email phone profileImage')
          .populate('receiver', 'fullName email phone profileImage');

        // Create room ID for this conversation
        const roomId = [sender, receiver].sort().join('-');

        // Emit to both users in the room
        io.to(roomId).emit('receiveMessage', populatedChat);
        
        // Also emit to individual user rooms (in case they're not in the chat room)
        io.to(receiver).emit('newMessage', populatedChat);
        io.to(sender).emit('messageSent', populatedChat);

        console.log(`📨 Message sent from ${sender} to ${receiver}`);
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('messageError', { error: error.message });
      }
    });

    // 🔹 Typing indicator
    socket.on('typing', ({ userId, otherUserId, isTyping }) => {
      const roomId = [userId, otherUserId].sort().join('-');
      
      if (isTyping) {
        if (!typingUsers.has(roomId)) {
          typingUsers.set(roomId, new Set());
        }
        typingUsers.get(roomId).add(userId);
      } else {
        if (typingUsers.has(roomId)) {
          typingUsers.get(roomId).delete(userId);
          if (typingUsers.get(roomId).size === 0) {
            typingUsers.delete(roomId);
          }
        }
      }

      // Notify the other user
      socket.to(otherUserId).emit('userTyping', {
        userId,
        isTyping,
        roomId
      });
    });

    // 🔹 Message read/seen status
    socket.on('messageRead', async ({ messageId, userId }) => {
      try {
        const message = await Chat.findById(messageId);
        if (message) {
          message.isRead = true;
          message.readAt = new Date();
          await message.save();

          // Notify the sender
          io.to(message.sender.toString()).emit('messageReadReceipt', {
            messageId,
            readBy: userId,
            readAt: message.readAt
          });
        }
      } catch (error) {
        console.error('Error marking message as read:', error);
      }
    });

    // 🔹 Delete message (soft delete)
    socket.on('deleteMessage', async ({ messageId, userId }) => {
      try {
        const message = await Chat.findById(messageId);
        if (message && message.sender.toString() === userId) {
          message.isDeleted = true;
          await message.save();

          const roomId = [message.sender.toString(), message.receiver.toString()].sort().join('-');
          io.to(roomId).emit('messageDeleted', { messageId });
        }
      } catch (error) {
        console.error('Error deleting message:', error);
      }
    });

    // 🔹 Call events
    socket.on('callUser', (data) => {
      const { to, from, offer, callerName } = data;
      io.to(to).emit('incomingCall', {
        from,
        offer,
        callerName,
        timestamp: new Date()
      });
      console.log(`📞 Call from ${from} to ${to}`);
    });

    socket.on('answerCall', (data) => {
      const { to, answer } = data;
      io.to(data.to).emit('callAccepted', {
        answer,
        timestamp: new Date()
      });
      console.log(`✅ Call answered: ${to}`);
    });

    socket.on('rejectCall', (data) => {
      io.to(data.to).emit('callRejected', {
        from: data.from,
        timestamp: new Date()
      });
      console.log(`❌ Call rejected by ${data.from}`);
    });

    socket.on('endCall', (data) => {
      io.to(data.to).emit('callEnded', {
        from: data.from,
        timestamp: new Date()
      });
      console.log(`📴 Call ended: ${data.from}`);
    });

    // 🔹 Video events (WebRTC signaling)
    socket.on('videoSignal', (data) => {
      io.to(data.to).emit('videoSignal', data.signal);
    });

    socket.on('iceCandidate', (data) => {
      io.to(data.to).emit('iceCandidate', data.candidate);
    });

    // 🔹 Get online users
    socket.on('getOnlineUsers', () => {
      const onlineUsers = Array.from(connectedUsers.keys());
      socket.emit('onlineUsers', onlineUsers);
    });

    // 🔹 Check if user is online
    socket.on('checkUserOnline', (userId) => {
      const isOnline = connectedUsers.has(userId);
      socket.emit('userOnlineStatus', { userId, isOnline });
    });

    // 🔹 Disconnect
    socket.on('disconnect', () => {
      console.log('🔴 User disconnected:', socket.id);
      
      let disconnectedUserId = null;
      for (const [userId, id] of connectedUsers.entries()) {
        if (id === socket.id) {
          disconnectedUserId = userId;
          connectedUsers.delete(userId);
          console.log(`❌ User removed: ${userId}`);
          break;
        }
      }

      // Broadcast user offline status
      if (disconnectedUserId) {
        socket.broadcast.emit('userOffline', { userId: disconnectedUserId });
      }

      // Clean up typing indicators
      for (const [roomId, users] of typingUsers.entries()) {
        if (disconnectedUserId && users.has(disconnectedUserId)) {
          users.delete(disconnectedUserId);
          if (users.size === 0) {
            typingUsers.delete(roomId);
          }
        }
      }
    });
  });
};

// ✅ Helper function to send notification from controller
const sendNotificationSocket = (target, notification) => {
  if (!io) return;

  if (target === 'all') {
    io.emit('notification:new', notification);
  } else {
    io.to(target).emit('notification:new', notification);
  }
};

// ✅ Helper function to emit chat message from controller
const emitChatMessage = (sender, receiver, message) => {
  if (!io) return;

  const roomId = [sender, receiver].sort().join('-');
  io.to(roomId).emit('receiveMessage', message);
  io.to(receiver).emit('newMessage', message);
};

// ✅ Helper function to get online users
const getOnlineUsers = () => {
  return Array.from(connectedUsers.keys());
};

// ✅ Helper function to check if user is online
const isUserOnline = (userId) => {
  return connectedUsers.has(userId);
};

// ✅ Helper function to get connected socket by userId
const getSocketByUserId = (userId) => {
  return connectedUsers.get(userId);
};

module.exports = { 
  initSocket, 
  sendNotificationSocket,
  emitChatMessage,
  getOnlineUsers,
  isUserOnline,
  getSocketByUserId
};
