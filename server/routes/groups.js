const express = require('express');
const Group = require('../models/Group');
const auth = require('../middleware/auth');
const router = express.Router();

// GET /api/groups - Get user's groups
router.get('/', auth, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.userId })
      .populate('members', 'username avatar isOnline')
      .populate('admin', 'username')
      .sort({ updatedAt: -1 });
    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/groups - Create a group
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, members } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    // Ensure creator is in members
    const allMembers = [...new Set([req.userId, ...(members || [])])];

    const group = new Group({
      name,
      description: description || '',
      members: allMembers,
      admin: req.userId
    });

    await group.save();
    await group.populate('members', 'username avatar isOnline');
    await group.populate('admin', 'username');

    res.status(201).json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/groups/:id/add-member
router.put('/:id/add-member', auth, async (req, res) => {
  try {
    const { userId } = req.body;
    const group = await Group.findById(req.params.id);

    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (group.admin.toString() !== req.userId) {
      return res.status(403).json({ message: 'Only admin can add members' });
    }

    if (!group.members.includes(userId)) {
      group.members.push(userId);
      await group.save();
    }

    await group.populate('members', 'username avatar isOnline');
    await group.populate('admin', 'username');

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/groups/:id/remove-member
router.put('/:id/remove-member', auth, async (req, res) => {
  try {
    const { userId } = req.body;
    const group = await Group.findById(req.params.id);

    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (group.admin.toString() !== req.userId) {
      return res.status(403).json({ message: 'Only admin can remove members' });
    }

    group.members = group.members.filter(m => m.toString() !== userId);
    await group.save();

    await group.populate('members', 'username avatar isOnline');
    await group.populate('admin', 'username');

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/groups/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members', 'username avatar isOnline')
      .populate('admin', 'username');
    if (!group) return res.status(404).json({ message: 'Group not found' });
    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
