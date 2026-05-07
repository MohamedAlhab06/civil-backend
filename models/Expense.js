const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  date: { type: String, required: true }, // YYYY-MM-DD
  category: {
    type: String,
    enum: ['materials', 'labour', 'equipment', 'transport', 'food', 'other'],
    default: 'materials'
  },
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  paidTo: { type: String, default: '' },
  siteName: { type: String, required: true },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  receiptNote: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Expense', expenseSchema);
