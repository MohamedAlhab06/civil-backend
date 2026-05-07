const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String },
  role: {
    type: String,
    enum: ['mason', 'helper', 'carpenter', 'electrician', 'plumber', 'painter', 'other'],
    default: 'helper'
  },
  dailyWage: { type: Number, required: true, default: 0 },
  siteName: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Worker', workerSchema);
