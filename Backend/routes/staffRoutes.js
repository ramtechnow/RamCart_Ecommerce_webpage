const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { fetchAdmin, requireRole } = require('../middleware/auth');

// Public staff login
router.post('/api/staff/login', staffController.staffLogin);

// Restore session from HttpOnly cookie / token
router.get('/api/staff/me', fetchAdmin, staffController.getStaffMe);
router.post('/api/staff/change-password', fetchAdmin, staffController.changeStaffPassword);

// Staff & HR Management
router.get('/api/staff/list', fetchAdmin, requireRole('admin', 'hr'), staffController.listStaff);
router.post('/api/staff/create', fetchAdmin, requireRole('admin', 'hr'), staffController.createStaff);
router.post('/api/staff/update', fetchAdmin, requireRole('admin', 'hr'), staffController.updateStaff);
router.post('/api/staff/delete', fetchAdmin, requireRole('admin'), staffController.deleteStaff);

// Attendance & Payroll
router.get('/api/staff/attendance', fetchAdmin, requireRole('admin', 'hr'), staffController.getAttendanceAndPayroll);
router.post('/api/staff/attendance', fetchAdmin, requireRole('admin', 'hr'), staffController.markAttendance);

module.exports = router;
