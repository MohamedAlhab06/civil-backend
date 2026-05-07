const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD format
  status: {
    type: String,
    enum: ['present', 'absent', 'half_day', 'overtime'],
    default: 'present'
  },
  hoursWorked: { type: Number, default: 8 },
  wageForDay: { type: Number, default: 0 }, // calculated wage
  advancePaid: { type: Number, default: 0 }, // advance given that day
  notes: { type: String, default: '' },
  siteName: { type: String, required: true },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Compound index to prevent duplicate attendance per worker per day
attendanceSchema.index({ worker: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
