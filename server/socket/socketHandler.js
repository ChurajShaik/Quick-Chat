const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');

// Map userId -> Set of socketIds (a user could have multiple tabs)
const onlineUsers = new Map();

module.exports = (io) => {
  // Auth middleware for socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      if (!user) return next(new Error('User not found'));

      socket.userId = decoded.userId;
      socket.username = user.username;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    console.log(`🟢 ${socket.username} connected (${socket.id})`);

    // Add to online users
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    // Update DB
    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });

    // Broadcast online status to all
    io.emit('user:online', { userId, isOnline: true });

    // Send current online users list to the connecting user
    const onlineUserIds = Array.from(onlineUsers.keys());
    socket.emit('users:online', onlineUserIds);

    // ---- DIRECT MESSAGE ----
    socket.on('message:send', async (data) => {
      try {
        const { recipientId, content, type = 'text', voiceUrl = '' } = data;

        const message = new Message({
          sender: userId,
          recipient: recipientId,
          content,
          type,
          voiceUrl,
          seenBy: [userId]
        });

        await message.save();
        await message.populate('sender', 'username avatar');
        await message.populate('seenBy', 'username');

        const messageObj = message.toObject();

        // Send to recipient if online
        if (onlineUsers.has(recipientId)) {
          onlineUsers.get(recipientId).forEach(sid => {
            io.to(sid).emit('message:receive', messageObj);
          });
        }

        // Confirm to sender
        socket.emit('message:sent', messageObj);
      } catch (err) {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // ---- GROUP MESSAGE ----
    socket.on('group:message:send', async (data) => {
      try {
        const { groupId, content, type = 'text', voiceUrl = '' } = data;

        const message = new Message({
          sender: userId,
          group: groupId,
          content,
          type,
          voiceUrl,
          seenBy: [userId]
        });

        await message.save();
        await message.populate('sender', 'username avatar');
        await message.populate('seenBy', 'username');

        const messageObj = message.toObject();

        // Broadcast to group room
        io.to(`group:${groupId}`).emit('group:message:receive', messageObj);
      } catch (err) {
        socket.emit('error', { message: 'Failed to send group message' });
      }
    });

    // ---- JOIN GROUP ROOM ----
    socket.on('group:join', (groupId) => {
      socket.join(`group:${groupId}`);
    });

    // ---- LEAVE GROUP ROOM ----
    socket.on('group:leave', (groupId) => {
      socket.leave(`group:${groupId}`);
    });

    // ---- MESSAGE SEEN ----
    socket.on('message:seen', async (data) => {
      try {
        const { messageId, senderId } = data;

        const message = await Message.findByIdAndUpdate(
          messageId,
          { $addToSet: { seenBy: userId } },
          { new: true }
        ).populate('seenBy', 'username');

        // Notify the sender that their message was seen
        if (senderId && onlineUsers.has(senderId)) {
          onlineUsers.get(senderId).forEach(sid => {
            io.to(sid).emit('message:seen:update', {
              messageId,
              seenBy: message.seenBy
            });
          });
        }

        // For group messages, broadcast seen update to the group
        if (message.group) {
          io.to(`group:${message.group}`).emit('message:seen:update', {
            messageId,
            seenBy: message.seenBy
          });
        }
      } catch (err) {
        console.error('Seen update error:', err);
      }
    });

    // ---- TYPING INDICATORS ----
    socket.on('typing:start', (data) => {
      const { recipientId, groupId } = data;
      if (recipientId && onlineUsers.has(recipientId)) {
        onlineUsers.get(recipientId).forEach(sid => {
          io.to(sid).emit('typing:start', { userId, username: socket.username });
        });
      }
      if (groupId) {
        socket.to(`group:${groupId}`).emit('typing:start', { userId, username: socket.username, groupId });
      }
    });

    socket.on('typing:stop', (data) => {
      const { recipientId, groupId } = data;
      if (recipientId && onlineUsers.has(recipientId)) {
        onlineUsers.get(recipientId).forEach(sid => {
          io.to(sid).emit('typing:stop', { userId });
        });
      }
      if (groupId) {
        socket.to(`group:${groupId}`).emit('typing:stop', { userId, groupId });
      }
    });

    // ---- WEBRTC SIGNALING ----
    const forwardToRecipient = (event, recipientId, payload) => {
      if (recipientId && onlineUsers.has(recipientId)) {
        onlineUsers.get(recipientId).forEach(sid => {
          io.to(sid).emit(event, payload);
        });
      }
    };

    socket.on('call:initiate', (data) => {
      forwardToRecipient('call:incoming', data.recipientId, {
        callerId: userId,
        callerSocketId: socket.id,
        callerInfo: { username: socket.username },
        type: data.type,
        signalData: data.signalData
      });
    });

    socket.on('call:accept', (data) => {
      io.to(data.callerSocketId).emit('call:accepted', { 
        signalData: data.signalData, 
        accepterSocketId: socket.id 
      });
    });

    socket.on('call:candidate', (data) => {
       io.to(data.targetSocketId).emit('call:candidate', { 
         candidate: data.candidate, 
         senderSocketId: socket.id 
       });
    });

    socket.on('call:reject', (data) => {
      io.to(data.callerSocketId).emit('call:rejected');
    });

    socket.on('call:end', (data) => {
      if (data.targetSocketId) {
        io.to(data.targetSocketId).emit('call:ended');
      }
    });

    // ---- DISCONNECT ----
    socket.on('disconnect', async () => {
      console.log(`🔴 ${socket.username} disconnected (${socket.id})`);

      if (onlineUsers.has(userId)) {
        onlineUsers.get(userId).delete(socket.id);
        if (onlineUsers.get(userId).size === 0) {
          onlineUsers.delete(userId);
          await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });
          io.emit('user:online', { userId, isOnline: false });
        }
      }
    });
  });
};
