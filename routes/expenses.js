const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');

// Get expenses for a date
router.get('/date/:date', auth, async (req, res) => {
  try {
    const expenses = await Expense.find({ date: req.params.date, siteName: req.user.siteName })
      .sort({ createdAt: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get expenses for a month
router.get('/month/:month', auth, async (req, res) => {
  try {
    const expenses = await Expense.find({
      date: { $regex: `^${req.params.month}` },
      siteName: req.user.siteName
    }).sort({ date: 1 });

    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const byCategory = expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});

    res.json({ expenses, total, byCategory });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add expense
router.post('/', auth, async (req, res) => {
  try {
    const { date, category, description, amount, paidTo, receiptNote } = req.body;
    const expense = new Expense({
      date, category, description, amount, paidTo, receiptNote,
      siteName: req.user.siteName,
      addedBy: req.user._id
    });
    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update expense
router.put('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, siteName: req.user.siteName },
      req.body,
      { new: true }
    );
    if (!expense) return res.status(404).json({ message: 'Expense not found' });
    res.json(expense);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete expense
router.delete('/:id', auth, async (req, res) => {
  try {
    await Expense.findOneAndDelete({ _id: req.params.id, siteName: req.user.siteName });
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
