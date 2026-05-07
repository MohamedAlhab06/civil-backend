const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const auth = require('../middleware/auth');

// Get all workers for this site
router.get('/', auth, async (req, res) => {
  try {
    const workers = await Worker.find({ siteName: req.user.siteName, isActive: true })
      .sort({ name: 1 });
    res.json(workers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add worker
router.post('/', auth, async (req, res) => {
  try {
    const { name, phone, role, dailyWage } = req.body;
    const worker = new Worker({
      name, phone, role, dailyWage,
      siteName: req.user.siteName,
      createdBy: req.user._id
    });
    await worker.save();
    res.status(201).json(worker);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update worker
router.put('/:id', auth, async (req, res) => {
  try {
    const worker = await Worker.findOneAndUpdate(
      { _id: req.params.id, siteName: req.user.siteName },
      req.body,
      { new: true }
    );
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    res.json(worker);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete (soft delete) worker
router.delete('/:id', auth, async (req, res) => {
  try {
    const worker = await Worker.findOneAndUpdate(
      { _id: req.params.id, siteName: req.user.siteName },
      { isActive: false },
      { new: true }
    );
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    res.json({ message: 'Worker removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
