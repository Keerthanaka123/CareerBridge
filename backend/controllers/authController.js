const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const MentorProfile = require('../models/MentorProfile');
const config = require('../config/env');
const { normalizeIndianPhone } = require('../utils/phoneUtils');
const { sendEmail, createInAppNotification } = require('../services/notificationService');

const signToken = (user, rememberMe = false) =>
  jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: rememberMe ? config.jwtRememberExpiresIn : config.jwtExpiresIn,
  });

const sanitizeUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar,
  isActive: user.isActive,
  notificationPreferences: user.notificationPreferences,
  createdAt: user.createdAt,
});

exports.register = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, role, termsAccepted } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit Indian mobile number.',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered. Please log in.',
      });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role, // validated to be 'student' or 'mentor' only
      termsAccepted: Boolean(termsAccepted),
    });

    if (role === 'student') {
      await StudentProfile.create({ user: user._id });
    } else if (role === 'mentor') {
      await MentorProfile.create({
        user: user._id,
        approvalStatus: 'pending',
      });
    }

    await createInAppNotification({
      userId: user._id,
      category: 'registration',
      title: 'Welcome to CareerBridge!',
      message:
        role === 'mentor'
          ? 'Your mentor account is registered. Complete your profile for admin approval.'
          : 'Your student account is ready. Explore the Learning Academy and Practice Zone!',
    });

    const emailResult = await sendEmail({
      userId: user._id,
      to: user.email,
      subject: 'Welcome to CareerBridge — Registration Successful',
      text: `Hi ${user.fullName}, your CareerBridge ${role} account has been created successfully. Please log in to continue.`,
      html: `<h2>Welcome to CareerBridge, ${user.fullName}!</h2><p>Your <strong>${role}</strong> account is registered. Please log in to begin your journey.</p>`,
      category: 'registration',
      userPreferences: user.notificationPreferences,
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Please log in with your credentials.',
      user: sanitizeUser(user),
      notificationStatus: emailResult.status,
    });
  } catch (error) {
    return next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Account not found. Please sign up first.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect email or password.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user, Boolean(rememberMe));

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Account not found. Please sign up first.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${config.frontendUrl}/reset-password?token=${rawToken}`;
    const emailResult = await sendEmail({
      userId: user._id,
      to: user.email,
      subject: 'CareerBridge — Password Reset Request',
      text: `You requested a password reset. Open this link within 30 minutes: ${resetUrl}`,
      html: `<p>Hi ${user.fullName},</p><p>Click the link below to reset your CareerBridge password (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      category: 'password_reset',
    });

    return res.status(200).json({
      success: true,
      message:
        emailResult.status === 'sent'
          ? 'Password reset instructions have been sent to your email.'
          : 'Password reset token generated. SMTP is not configured, so check the development preview link below.',
      ...(emailResult.status !== 'sent' ? { devResetToken: rawToken, devResetUrl: resetUrl } : {}),
    });
  } catch (error) {
    return next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    await sendEmail({
      userId: user._id,
      to: user.email,
      subject: 'CareerBridge — Password Changed',
      text: `Hi ${user.fullName}, your CareerBridge password was successfully updated.`,
      category: 'password_reset',
    });

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully. Please log in.',
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateNotificationPreferences = async (req, res, next) => {
  try {
    const { emailNotifications, smsNotifications, promotionalConsent } = req.body;
    const user = await User.findById(req.user._id);

    if (typeof emailNotifications === 'boolean') {
      user.notificationPreferences.emailNotifications = emailNotifications;
    }
    if (typeof smsNotifications === 'boolean') {
      user.notificationPreferences.smsNotifications = smsNotifications;
    }
    if (typeof promotionalConsent === 'boolean') {
      user.notificationPreferences.promotionalConsent = promotionalConsent;
    }

    await user.save({ validateBeforeSave: false });
    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated.',
      notificationPreferences: user.notificationPreferences,
    });
  } catch (error) {
    return next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a valid new password (min 8 chars) are required.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    return next(error);
  }
};
