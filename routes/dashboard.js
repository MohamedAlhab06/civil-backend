const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Expense = require('../models/Expense');
const Worker = require('../models/Worker');
const auth = require('../middleware/auth');

// Get today's summary
router.get('/today', auth, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const site = req.user.siteName;

    const totalWorkers = await Worker.countDocuments({ siteName: site, isActive: true });
    const todayAttendance = await Attendance.find({ date: today, siteName: site });

    const present = todayAttendance.filter(a => a.status === 'present' || a.status === 'overtime').length;
    const halfDay = todayAttendance.filter(a => a.status === 'half_day').length;
    const absent = totalWorkers - todayAttendance.length;

    const labourCost = todayAttendance.reduce((sum, a) => sum + a.wageForDay, 0);
    const todayExpenses = await Expense.find({ date: today, siteName: site });
    const otherExpenses = todayExpenses.reduce((sum, e) => sum + e.amount, 0);

    res.json({
      date: today,
      totalWorkers,
      present,
      halfDay,
      absent,
      labourCost,
      otherExpenses,
      totalCost: labourCost + otherExpenses
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get monthly summary
router.get('/month/:month', auth, async (req, res) => {
  try {
    const { month } = req.params;
    const site = req.user.siteName;

    const attendance = await Attendance.find({
      date: { $regex: `^${month}` }, siteName: site
    });
    const expenses = await Expense.find({
      date: { $regex: `^${month}` }, siteName: site
    });

    const totalLabour = attendance.reduce((sum, a) => sum + a.wageForDay, 0);
    const totalAdvance = attendance.reduce((sum, a) => sum + a.advancePaid, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

    // Daily breakdown
    const dailyMap = {};
    attendance.forEach(a => {
      if (!dailyMap[a.date]) dailyMap[a.date] = { date: a.date, labour: 0, expenses: 0, workers: 0 };
      dailyMap[a.date].labour += a.wageForDay;
      dailyMap[a.date].workers++;
    });
    expenses.forEach(e => {
      if (!dailyMap[e.date]) dailyMap[e.date] = { date: e.date, labour: 0, expenses: 0, workers: 0 };
      dailyMap[e.date].expenses += e.amount;
    });

    const dailyBreakdown = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      month,
      totalLabour,
      totalAdvance,
      netLabourPayable: totalLabour - totalAdvance,
      totalExpenses,
      grandTotal: totalLabour + totalExpenses,
      dailyBreakdown
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
