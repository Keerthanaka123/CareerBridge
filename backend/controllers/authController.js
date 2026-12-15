const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const MentorProfile = require('../models/MentorProfile');
const { dispatchNotification } = require('../services/notificationService');
const { normalizeIndianPhone } = require('../validators/authValidators');

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign({ id: user._id, role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    avatarUrl: user.avatarUrl,
    notificationPreferences: user.notificationPreferences,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Public registration for Student or Mentor accounts only.
 * Does NOT auto-login; redirects user to login page per specification.
 */
exports.register = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, role, acceptedTerms } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = req.normalizedPhone || normalizeIndianPhone(phone);

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered. Please log in.',
      });
    }

    const user = await User.create({
      fullName: fullName.trim().replace(/\s+/g, ' '),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role, // validated as 'student' or 'mentor' only
      acceptedTermsAt: acceptedTerms ? new Date() : new Date(),
    });

    if (role === 'student') {
      await StudentProfile.create({
        user: user._id,
        badges: [
          {
            name: 'CareerBridge Explorer',
            description: 'Joined CareerBridge to build career readiness.',
          },
        ],
      });
    } else if (role === 'mentor') {
      await MentorProfile.create({
        user: user._id,
        approvalStatus: 'pending',
      });
    }

    await dispatchNotification({
      user,
      eventType: 'registration_success',
      subject: 'Welcome to CareerBridge — Registration Successful',
      message: `Hello ${user.fullName}, your ${user.role} account on CareerBridge has been created successfully. Please log in to access your portal.`,
      sendEmailChannel: true,
      sendSmsChannel: false,
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Please log in to continue.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Strict login behavior:
 * - Unregistered email -> "Account not found. Please sign up first."
 * - Wrong password -> "Incorrect email or password."
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Account not found. Please sign up first.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact an administrator.',
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Incorrect email or password.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const expiresIn = rememberMe ? '30d' : process.env.JWT_EXPIRES_IN || '7d';
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn });

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 */
exports.getMe = async (req, res, next) => {
  try {
    let profile = null;
    if (req.user.role === 'student') {
      profile = await StudentProfile.findOne({ user: req.user._id });
    } else if (req.user.role === 'mentor') {
      profile = await MentorProfile.findOne({ user: req.user._id });
    }

    return res.status(200).json({
      success: true,
      user: sanitizeUser(req.user),
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/forgot-password
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Account not found. Please sign up first.',
      });
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 mins
    await user.save({ validateBeforeSave: false });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetLink = `${clientUrl}/reset-password/${resetToken}`;

    const notificationResult = await dispatchNotification({
      user,
      eventType: 'password_reset',
      subject: 'CareerBridge Password Reset Request',
      message: `Hello ${user.fullName}, use this link within 30 minutes to reset your password: ${resetLink}`,
      sendEmailChannel: true,
      sendSmsChannel: false,
    });

    const emailLog = notificationResult.find((r) => r.channel === 'email');

    return res.status(200).json({
      success: true,
      message:
        emailLog?.status === 'sent'
          ? 'Password reset instructions have been sent to your email.'
          : 'Password reset link generated (SMTP not configured — preview mode active).',
      ...(emailLog?.status !== 'sent' ? { devResetToken: resetToken, devResetLink: resetLink } : {}),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/reset-password/:token
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset link is invalid or has expired.',
      });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    await dispatchNotification({
      user,
      eventType: 'account_update',
      subject: 'CareerBridge Password Updated',
      message: 'Your CareerBridge password was successfully updated. If you did not perform this change, contact support immediately.',
      sendEmailChannel: true,
      sendSmsChannel: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset successful! You can now log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/auth/preferences
 */
exports.updateNotificationPreferences = async (req, res, next) => {
  try {
    const { emailTransactional, smsTransactional, promotionalOptIn } = req.body;
    const user = await User.findById(req.user._id);
    if (typeof emailTransactional === 'boolean') {
      user.notificationPreferences.emailTransactional = emailTransactional;
    }
    if (typeof smsTransactional === 'boolean') {
      user.notificationPreferences.smsTransactional = smsTransactional;
    }
    if (typeof promotionalOptIn === 'boolean') {
      user.notificationPreferences.promotionalOptIn = promotionalOptIn;
    }
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated.',
      notificationPreferences: user.notificationPreferences,
    });
  } catch (error) {
    next(error);
  }
};
