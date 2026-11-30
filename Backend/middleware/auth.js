const jwt = require('jsonwebtoken');
const User = require('../models/User');

const STAFF_ROLES = ['admin', 'sales_manager', 'purchase_entry', 'hr', 'reception'];
const SUPER_ADMIN_EMAIL = 'bvhss20@gmail.com';

// Extract JWT from HttpOnly cookie first, then fallback to headers
function extractToken(req) {
  if (req.cookies && req.cookies.ramcart_token) {
    return req.cookies.ramcart_token;
  }
  const headerToken = req.header('auth-token');
  if (headerToken) return headerToken;

  const authHeader = req.header('authorization') || req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function getCookieOptions(req) {
  const isHttps = Boolean(
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production'
  );
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  };
}

exports.setAuthCookie = (res, req, token) => {
  res.cookie('ramcart_token', token, getCookieOptions(req));
};

exports.clearAuthCookie = (res, req) => {
  const opts = getCookieOptions(req);
  res.clearCookie('ramcart_token', {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path
  });
};

exports.extractToken = extractToken;
exports.STAFF_ROLES = STAFF_ROLES;

// Middleware to fetch user from token (cookie or header)
exports.fetchUser = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).send({ errors: "Please authenticate using a valid token" });
  }
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    req.user = data.user || data.staff;
    next();
  } catch (error) {
    return res.status(401).send({ errors: "Please authenticate using a valid token" });
  }
};

// Middleware to fetch user/staff and verify admin or staff role (vendor login removed)
exports.fetchAdmin = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).send({ errors: "Please authenticate using a valid token" });
  }
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    const claim = data && (data.user || data.staff);
    if (!claim) {
      return res.status(401).send({ errors: "Please authenticate using a valid token" });
    }

    // Handle Staff collection tokens
    if (claim.isStaff) {
      try {
        const Staff = require('../models/Staff');
        const staffDoc = await Staff.findById(claim.id || claim._id).select('-password');
        if (!staffDoc || !staffDoc.isActive) {
          return res.status(403).send({ errors: "Staff account is inactive or not found." });
        }
        req.user = {
          id: staffDoc._id.toString(),
          _id: staffDoc._id.toString(),
          staffId: staffDoc.staffId,
          username: staffDoc.username,
          name: staffDoc.name,
          email: staffDoc.email || '',
          role: staffDoc.role,
          isAdmin: staffDoc.role === 'admin',
          isStaff: true
        };
        return next();
      } catch (staffErr) {
        console.error("fetchAdmin Staff lookup error:", staffErr);
        return res.status(500).send({ errors: "Internal Server Error" });
      }
    }

    const emailLower = (claim.email || '').toLowerCase();
    let isSuper = Boolean(claim.isAdmin || emailLower === SUPER_ADMIN_EMAIL || claim.role === 'admin');
    let effectiveRole = isSuper ? 'admin' : (STAFF_ROLES.includes(claim.role) ? claim.role : 'customer');

    // Live MongoDB lookup if token claims don't show staff/admin privileges yet
    if (!isSuper && !STAFF_ROLES.includes(effectiveRole)) {
      try {
        const query = [];
        if (claim.id !== undefined) query.push({ id: claim.id });
        if (claim._id) query.push({ _id: claim._id });
        if (claim.email) query.push({ email: { $regex: new RegExp("^" + claim.email + "$", "i") } });

        if (query.length > 0) {
          const dbUser = await User.findOne({ $or: query });
          if (dbUser) {
            if (dbUser.isAdmin || (dbUser.email || '').toLowerCase() === SUPER_ADMIN_EMAIL || dbUser.role === 'admin') {
              isSuper = true;
              effectiveRole = 'admin';
            } else if (STAFF_ROLES.includes(dbUser.role)) {
              effectiveRole = dbUser.role;
            }
          }
        }
      } catch (dbErr) {
        console.error("fetchAdmin DB lookup error:", dbErr);
      }
    }

    if (isSuper || STAFF_ROLES.includes(effectiveRole)) {
      req.user = {
        ...claim,
        isAdmin: isSuper,
        role: effectiveRole
      };
      next();
    } else {
      return res.status(403).send({ errors: "Access denied. Staff or Admin privileges required." });
    }
  } catch (error) {
    return res.status(401).send({ errors: "Please authenticate using a valid token" });
  }
};

// Role-based access guard (Super Admin always passes)
exports.requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: "Authentication required" });
    }
    const emailLower = (req.user.email || '').toLowerCase();
    if (req.user.isAdmin || req.user.role === 'admin' || emailLower === SUPER_ADMIN_EMAIL) {
      return next();
    }
    if (allowedRoles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({
      success: false,
      error: `Access denied. Required role: ${allowedRoles.join(' or ')}`
    });
  };
};
