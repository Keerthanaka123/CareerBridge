const { body, validationResult } = require('express-validator');

/**
 * Normalize and validate an Indian 10-digit mobile number (optionally prefixed with +91).
 * Returns normalized "+91XXXXXXXXXX" string or null if invalid.
 */
function normalizeIndianPhone(rawPhone) {
  if (typeof rawPhone !== 'string') return null;
  const cleaned = rawPhone.replace(/[\s-]/g, '');
  let digits = cleaned;
  if (cleaned.startsWith('+91')) {
    digits = cleaned.slice(3);
  }

  // Must be exact 10 digits starting with 6, 7, 8, or 9
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }

  // Reject all identical digits (e.g., 9999999999, 6666666666)
  if (/^(\d)\1{9}$/.test(digits)) {
    return null;
  }

  // Reject sequential dummy numbers like 6789012345 or 9012345678
  const sequentialPatterns = ['6789012345', '7890123456', '8901234567', '9012345678'];
  if (sequentialPatterns.includes(digits)) {
    return null;
  }

  return `+91${digits}`;
}

const registerValidationRules = [
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 3, max: 50 })
    .withMessage('Full name must be between 3 and 50 characters.')
    .matches(/^[A-Za-z][A-Za-z\s]*[A-Za-z]$/)
    .withMessage('Full name may only contain letters and spaces.')
    .custom((val) => {
      if (!/[A-Za-z]/.test(val)) {
        throw new Error('Full name must contain letters.');
      }
      return true;
    }),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required.')
    .custom((val, { req }) => {
      const normalized = normalizeIndianPhone(val);
      if (!normalized) {
        throw new Error('Please enter a valid 10-digit Indian mobile number (optionally with +91).');
      }
      req.normalizedPhone = normalized;
      return true;
    }),

  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter.')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter.')
    .matches(/\d/)
    .withMessage('Password must contain at least one number.')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must contain at least one special character.'),

  body('confirmPassword')
    .notEmpty()
    .withMessage('Please confirm your password.')
    .custom((val, { req }) => {
      if (val !== req.body.password) {
        throw new Error('Passwords do not match.');
      }
      return true;
    }),

  body('role')
    .notEmpty()
    .withMessage('Account role is required.')
    .isIn(['student', 'mentor'])
    .withMessage('Public registration only supports Student or Mentor accounts.'),

  body('acceptedTerms')
    .custom((val) => val === true || val === 'true')
    .withMessage('You must accept the Terms and Conditions to register.'),
];

const loginValidationRules = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('Password is required.'),
];

const passwordResetRules = [
  body('password')
    .notEmpty()
    .withMessage('New password is required.')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter.')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter.')
    .matches(/\d/)
    .withMessage('Password must contain at least one number.')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must contain at least one special character.'),
];

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

module.exports = {
  normalizeIndianPhone,
  registerValidationRules,
  loginValidationRules,
  passwordResetRules,
  validateRequest,
};
