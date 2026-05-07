const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Worker = require('../models/Worker');
const auth = require('../middleware/auth');

// Get attendance for a date
router.get('/date/:date', auth, async (req, res) => {
  try {
    const workers = await Worker.find({ siteName: req.user.siteName, isActive: true });
    const attendances = await Attendance.find({
      date: req.params.date,
      siteName: req.user.siteName
    }).populate('worker', 'name role dailyWage');

    // Map attendance to workers
    const result = workers.map(worker => {
      const att = attendances.find(a => a.worker?._id?.toString() === worker._id.toString());
      return {
        worker: { _id: worker._id, name: worker.name, role: worker.role, dailyWage: worker.dailyWage },
        attendance: att || null
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Mark / Update attendance
router.post('/mark', auth, async (req, res) => {
  try {
    const { workerId, date, status, advancePaid, notes } = req.body;
    const worker = await Worker.findById(workerId);
    if (!worker) return res.status(404).json({ message: 'Worker not found' });

    // Calculate wage based on status
    let wageForDay = 0;
    if (status === 'present') wageForDay = worker.dailyWage;
    else if (status === 'half_day') wageForDay = worker.dailyWage / 2;
    else if (status === 'overtime') wageForDay = worker.dailyWage * 1.5;
    else wageForDay = 0; // absent

    const attendance = await Attendance.findOneAndUpdate(
      { worker: workerId, date },
      {
        worker: workerId,
        date,
        status,
        wageForDay,
        advancePaid: advancePaid || 0,
        notes: notes || '',
        siteName: req.user.siteName,
        markedBy: req.user._id
      },
      { upsert: true, new: true }
    );

    res.json(attendance);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get monthly attendance for a worker
router.get('/worker/:workerId/month/:month', auth, async (req, res) => {
  try {
    const { workerId, month } = req.params; // month format: 2024-01
    const records = await Attendance.find({
      worker: workerId,
      date: { $regex: `^${month}` },
      siteName: req.user.siteName
    }).sort({ date: 1 });

    const totalWage = records.reduce((sum, r) => sum + r.wageForDay, 0);
    const totalAdvance = records.reduce((sum, r) => sum + r.advancePaid, 0);
    const presentDays = records.filter(r => r.status === 'present' || r.status === 'overtime').length;
    const halfDays = records.filter(r => r.status === 'half_day').length;

    res.json({ records, summary: { totalWage, totalAdvance, netPayable: totalWage - totalAdvance, presentDays, halfDays } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all attendance for a month (all workers)
router.get('/month/:month', auth, async (req, res) => {
  try {
    const { month } = req.params;
    const records = await Attendance.find({
      date: { $regex: `^${month}` },
      siteName: req.user.siteName
    }).populate('worker', 'name role dailyWage').sort({ date: 1 });

    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
