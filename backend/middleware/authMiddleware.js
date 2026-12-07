const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config/env');

const extractToken = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return req.headers.authorization.split(' ')[1];
  }
  return null;
};

/**
 * Protect routes: requires a valid JWT and active user account.
 */
const protect = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    if (!config.jwtSecret) {
      return res.status(500).json({
        success: false,
        message: 'Server JWT configuration is missing.',
      });
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    const isExpired = error.name === 'TokenExpiredError';
    return res.status(401).json({
      success: false,
      message: isExpired
        ? 'Your session has expired. Please log in again.'
        : 'Invalid authentication token.',
    });
  }
};

/**
 * Optional auth: attaches req.user if a valid token is present, otherwise continues cleanly.
 */
const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token && config.jwtSecret) {
      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) {
        req.user = user;
      }
    }
  } catch (_err) {
    // Ignore invalid optional tokens
  }
  return next();
};

/**
 * Role-based authorization middleware.
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. You do not have permission to access this resource.',
    });
  }
  return next();
};

module.exports = { protect, optionalAuth, authorize };
