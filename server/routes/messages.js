const express = require('express');
const multer = require('multer');
const path = require('path');
const Message = require('../models/Message');
const auth = require('../middleware/auth');
const router = express.Router();

const fs = require('fs');

// Configure multer for voice messages
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, `voice_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.webm`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  }
});

// GET /api/messages/:recipientId - Get DM messages
router.get('/:recipientId', auth, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.userId, recipient: req.params.recipientId },
        { sender: req.params.recipientId, recipient: req.userId }
      ]
    })
    .populate('sender', 'username avatar')
    .populate('seenBy', 'username')
    .sort({ createdAt: 1 })
    .limit(100);

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/messages/group/:groupId - Get group messages
router.get('/group/:groupId', auth, async (req, res) => {
  try {
    const messages = await Message.find({ group: req.params.groupId })
      .populate('sender', 'username avatar')
      .populate('seenBy', 'username')
      .sort({ createdAt: 1 })
      .limit(100);

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/messages/voice - Upload voice message
router.post('/voice', auth, upload.single('voice'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No audio file uploaded' });
    }

    const voiceUrl = `/uploads/${req.file.filename}`;
    
    const messageData = {
      sender: req.userId,
      type: 'voice',
      voiceUrl,
      seenBy: [req.userId]
    };

    if (req.body.recipientId) {
      messageData.recipient = req.body.recipientId;
    } else if (req.body.groupId) {
      messageData.group = req.body.groupId;
    }

    const message = new Message(messageData);
    await message.save();
    await message.populate('sender', 'username avatar');

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/messages/seen/:messageId - Mark message as seen
router.put('/seen/:messageId', auth, async (req, res) => {
  try {
    const message = await Message.findByIdAndUpdate(
      req.params.messageId,
      { $addToSet: { seenBy: req.userId } },
      { new: true }
    ).populate('seenBy', 'username');

    res.json(message);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
