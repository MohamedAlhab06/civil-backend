const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, phone, password, siteName, role } = req.body;
    const exists = await User.findOne({ phone });
    if (exists) return res.status(400).json({ message: 'Phone number already registered' });

    const user = new User({ name, phone, password, siteName, role: role || 'admin' });
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, phone: user.phone, siteName: user.siteName, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { phone, password } = req.body;
    const user = await User.findOne({ phone });
    if (!user) return res.status(400).json({ message: 'Phone number not found' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ message: 'Wrong password' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({
      token,
      user: { id: user._id, name: user.name, phone: user.phone, siteName: user.siteName, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Forgot password - verify phone + siteName, then set new password
// (no email/SMS in this app, so siteName acts as a simple identity check)
router.post('/forgot-password', async (req, res) => {
  try {
    const { phone, siteName, newPassword } = req.body;
    if (!phone || !siteName || !newPassword) {
      return res.status(400).json({ message: 'Phone, site name and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({ phone });
    if (!user) return res.status(400).json({ message: 'Phone number not found' });

    if (user.siteName.trim().toLowerCase() !== siteName.trim().toLowerCase()) {
      return res.status(400).json({ message: 'Site name does not match this account' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password reset successfully. Please login.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get profile
router.get('/me', auth, async (req, res) => {
  res.json(req.user);
});
// Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, siteName } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name, siteName }, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Change password
router.put('/password', auth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) return res.status(400).json({ message: 'Current password is wrong' });
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
module.exports = router;
