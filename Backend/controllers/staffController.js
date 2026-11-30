const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Staff = require('../models/Staff');
const StaffAttendance = require('../models/StaffAttendance');
const { setAuthCookie, STAFF_ROLES } = require('../middleware/auth');

const ROLE_PREFIX = {
  admin: 'SA',
  sales_manager: 'SM',
  purchase_entry: 'PE',
  hr: 'HR',
  reception: 'RC'
};

const ROLE_DEPT = {
  admin: 'Management',
  sales_manager: 'Sales & Merchandising',
  purchase_entry: 'Purchase & Inventory',
  hr: 'Human Resources',
  reception: 'Customer Support'
};

// POST /api/staff/login — Username + Password login for internal staff
exports.staffLogin = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username and password are required.' });
    }

    const staff = await Staff.findOne({ username: String(username).trim().toLowerCase() });
    if (!staff) {
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }

    if (!staff.isActive) {
      return res.status(403).json({ success: false, error: 'Account is deactivated. Contact Super Admin.' });
    }

    if (staff.lockUntil && staff.lockUntil > new Date()) {
      const minsLeft = Math.ceil((staff.lockUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({
        success: false,
        error: `Account temporarily locked due to failed attempts. Try again in ${minsLeft} minute(s).`
      });
    }

    const isMatch = await bcrypt.compare(password, staff.password);
    if (!isMatch) {
      staff.failedLoginAttempts = (staff.failedLoginAttempts || 0) + 1;
      if (staff.failedLoginAttempts >= 5) {
        staff.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lockout
      }
      await staff.save();
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }

    staff.failedLoginAttempts = 0;
    staff.lockUntil = null;
    staff.lastLogin = new Date();
    await staff.save();

    const payload = {
      staff: {
        id: staff._id.toString(),
        staffId: staff.staffId,
        username: staff.username,
        name: staff.name,
        email: staff.email || '',
        role: staff.role,
        isAdmin: staff.role === 'admin',
        isStaff: true
      }
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
    setAuthCookie(res, req, token);

    res.json({
      success: true,
      token,
      user: {
        uid: staff._id.toString(),
        staffId: staff.staffId,
        username: staff.username,
        name: staff.name,
        email: staff.email || null,
        role: staff.role,
        department: staff.department,
        mustChangePassword: Boolean(staff.mustChangePassword),
        isStaff: true,
        emailVerified: true
      }
    });
  } catch (error) {
    console.error('Error in staffLogin:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// GET /api/staff/me — Restore staff session from HttpOnly cookie or token
exports.getStaffMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }
    res.json({
      success: true,
      user: {
        uid: req.user.id || req.user._id || req.user.email,
        staffId: req.user.staffId || '',
        username: req.user.username || '',
        name: req.user.name,
        email: req.user.email || null,
        role: req.user.role,
        isStaff: Boolean(req.user.isStaff),
        emailVerified: true
      }
    });
  } catch (error) {
    console.error('Error in getStaffMe:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// POST /api/staff/change-password — Logged-in staff changes own password
exports.changeStaffPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, error: 'New password must be at least 8 characters.' });
    }
    if (!req.user || !req.user.isStaff) {
      return res.status(400).json({ success: false, error: 'Only staff portal accounts can change password here.' });
    }

    const staff = await Staff.findById(req.user.id || req.user._id);
    if (!staff) {
      return res.status(404).json({ success: false, error: 'Staff record not found.' });
    }

    if (currentPassword) {
      const ok = await bcrypt.compare(currentPassword, staff.password);
      if (!ok) {
        return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
      }
    }

    staff.password = await bcrypt.hash(newPassword, 10);
    staff.mustChangePassword = false;
    await staff.save();

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Error in changeStaffPassword:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// GET /api/staff/list — Super Admin & HR list all staff
exports.listStaff = async (req, res) => {
  try {
    const staffList = await Staff.find({}, { password: 0 }).sort({ createdAt: -1 });
    res.json({ success: true, staff: staffList });
  } catch (error) {
    console.error('Error in listStaff:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// POST /api/staff/create — Super Admin & HR create new staff login
exports.createStaff = async (req, res) => {
  try {
    const { name, username, password, role, email, phone, salary, department } = req.body;
    if (!name || !username || !password || !role) {
      return res.status(400).json({ success: false, error: 'Name, username, password, and role are required.' });
    }
    if (!STAFF_ROLES.includes(role)) {
      return res.status(400).json({ success: false, error: 'Invalid staff role.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }
    // Only Super Admin can create another Super Admin
    if (role === 'admin' && req.user.role !== 'admin' && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: 'Only Super Admin can create another Super Admin.' });
    }

    const cleanUsername = String(username).trim().toLowerCase();
    const existing = await Staff.findOne({ username: cleanUsername });
    if (existing) {
      return res.status(400).json({ success: false, error: 'Username already exists.' });
    }

    const prefix = ROLE_PREFIX[role] || 'ST';
    const count = await Staff.countDocuments({ role });
    const staffId = `RAM-${prefix}-${String(count + 1).padStart(3, '0')}`;

    const hashedPassword = await bcrypt.hash(password, 10);
    const staff = new Staff({
      staffId,
      name: String(name).trim(),
      username: cleanUsername,
      password: hashedPassword,
      email: email ? String(email).trim() : '',
      phone: phone ? String(phone).trim() : '',
      role,
      department: department || ROLE_DEPT[role] || 'Operations',
      salary: Number(salary) || 15000,
      isActive: true,
      mustChangePassword: true,
      createdBy: req.user.name || req.user.email || 'Super Admin'
    });

    await staff.save();
    const safeObj = staff.toObject();
    delete safeObj.password;

    res.json({ success: true, staff: safeObj });
  } catch (error) {
    console.error('Error in createStaff:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// POST /api/staff/update — Super Admin & HR update staff
exports.updateStaff = async (req, res) => {
  try {
    const { id, name, role, email, phone, salary, department, isActive, resetPassword } = req.body;
    if (!id) {
      return res.status(400).json({ success: false, error: 'Staff ID is required.' });
    }

    const staff = await Staff.findById(id);
    if (!staff) {
      return res.status(404).json({ success: false, error: 'Staff member not found.' });
    }

    if (role && role !== staff.role) {
      if (!STAFF_ROLES.includes(role)) {
        return res.status(400).json({ success: false, error: 'Invalid role.' });
      }
      if (role === 'admin' && req.user.role !== 'admin' && !req.user.isAdmin) {
        return res.status(403).json({ success: false, error: 'Only Super Admin can assign Super Admin role.' });
      }
      staff.role = role;
      if (!department) staff.department = ROLE_DEPT[role] || staff.department;
    }

    if (name !== undefined) staff.name = String(name).trim();
    if (email !== undefined) staff.email = String(email).trim();
    if (phone !== undefined) staff.phone = String(phone).trim();
    if (salary !== undefined) staff.salary = Number(salary) || 0;
    if (department !== undefined) staff.department = String(department).trim();
    if (typeof isActive === 'boolean') staff.isActive = isActive;

    if (resetPassword && String(resetPassword).length >= 6) {
      staff.password = await bcrypt.hash(String(resetPassword), 10);
      staff.mustChangePassword = true;
      staff.failedLoginAttempts = 0;
      staff.lockUntil = null;
    }

    await staff.save();
    const safeObj = staff.toObject();
    delete safeObj.password;

    res.json({ success: true, staff: safeObj });
  } catch (error) {
    console.error('Error in updateStaff:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// POST /api/staff/delete — Super Admin deletes staff
exports.deleteStaff = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ success: false, error: 'Staff ID is required.' });
    await Staff.findByIdAndDelete(id);
    await StaffAttendance.deleteMany({ staffId: id });
    res.json({ success: true, message: 'Staff account removed.' });
  } catch (error) {
    console.error('Error in deleteStaff:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// GET /api/staff/attendance?month=YYYY-MM — Attendance & Payroll summary
exports.getAttendanceAndPayroll = async (req, res) => {
  try {
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const month = req.query.month || defaultMonth;
    const [yearNum, monthNum] = month.split('-').map(Number);
    const daysInMonth = new Date(yearNum, monthNum, 0).getDate() || 30;

    const staffList = await Staff.find({ isActive: true }, { password: 0 }).sort({ staffId: 1 });
    const records = await StaffAttendance.find({
      date: { $regex: `^${month}` }
    });

    const payroll = staffList.map((s) => {
      const myRecs = records.filter((r) => String(r.staffId) === String(s._id));
      const present = myRecs.filter((r) => r.status === 'present').length;
      const halfDay = myRecs.filter((r) => r.status === 'half_day').length;
      const absent = myRecs.filter((r) => r.status === 'absent').length;
      const leave = myRecs.filter((r) => r.status === 'leave').length;
      const effectiveDays = present + halfDay * 0.5;
      const baseSalary = Number(s.salary || 0);
      const earnedSalary = myRecs.length > 0
        ? Math.round((baseSalary / daysInMonth) * effectiveDays)
        : 0;

      return {
        staffObjectId: s._id,
        staffId: s.staffId,
        name: s.name,
        role: s.role,
        department: s.department,
        baseSalary,
        present,
        halfDay,
        absent,
        leave,
        effectiveDays,
        daysInMonth,
        earnedSalary
      };
    });

    res.json({ success: true, month, daysInMonth, records, payroll });
  } catch (error) {
    console.error('Error in getAttendanceAndPayroll:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// POST /api/staff/attendance — HR / Super Admin marks daily attendance
exports.markAttendance = async (req, res) => {
  try {
    const { staffObjectId, date, status, note } = req.body;
    if (!staffObjectId || !date || !status) {
      return res.status(400).json({ success: false, error: 'Staff, date, and status are required.' });
    }

    const staff = await Staff.findById(staffObjectId);
    if (!staff) {
      return res.status(404).json({ success: false, error: 'Staff member not found.' });
    }

    const record = await StaffAttendance.findOneAndUpdate(
      { staffId: staff._id, date },
      {
        $set: {
          staffCode: staff.staffId,
          staffName: staff.name,
          status,
          note: note || '',
          markedBy: req.user.name || req.user.email || 'HR',
          updatedAt: new Date()
        }
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, record });
  } catch (error) {
    console.error('Error in markAttendance:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};
