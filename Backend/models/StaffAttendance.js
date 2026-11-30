const mongoose = require('mongoose');

const StaffAttendanceSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  staffCode: {
    type: String,
    required: true
  },
  staffName: {
    type: String,
    required: true
  },
  date: {
    type: String, // YYYY-MM-DD
    required: true
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'half_day', 'leave'],
    default: 'present'
  },
  note: {
    type: String,
    default: ''
  },
  markedBy: {
    type: String,
    default: 'HR'
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

StaffAttendanceSchema.index({ staffId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('StaffAttendance', StaffAttendanceSchema);
