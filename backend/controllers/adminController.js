const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const Module = require('../models/Module');
const Quiz = require('../models/Quiz');
const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const LearningProgress = require('../models/LearningProgress');
const { normalizeIndianPhone } = require('../utils/phoneUtils');
const { sendEmail, sendSMS, createInAppNotification } = require('../services/notificationService');

exports.getAdminOverview = async (_req, res, next) => {
  try {
    const [
      totalStudents,
      totalMentors,
      totalModules,
      totalQuizzes,
      totalTests,
      totalBookings,
      paidPayments,
      completedDonations,
      pendingMentorApprovals,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'mentor' }),
      Module.countDocuments(),
      Quiz.countDocuments(),
      Test.countDocuments(),
      Booking.countDocuments(),
      Payment.find({ status: 'paid' }),
      Donation.find({ status: 'completed' }),
      MentorProfile.countDocuments({ approvalStatus: 'pending' }),
    ]);

    const totalRevenue = paidPayments.reduce((sum, p) => sum + p.totalAmount, 0);
    const totalDonationsAmount = completedDonations.reduce((sum, d) => sum + d.amount, 0);

    return res.status(200).json({
      success: true,
      overview: {
        totalStudents,
        totalMentors,
        totalModules,
        totalQuizzes,
        totalTests,
        totalBookings,
        successfulPaymentsCount: paidPayments.length,
        totalRevenue,
        donationsCount: completedDonations.length,
        totalDonationsAmount,
        pendingMentorApprovals,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, search, isActive } = req.query;
    const filter = {};
    if (role && role !== 'all') filter.role = role;
    if (isActive !== undefined && isActive !== 'all') filter.isActive = isActive === 'true';
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, users });
  } catch (error) {
    return next(error);
  }
};

exports.toggleUserActive = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own admin account.' });
    }

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: `User account ${user.isActive ? 'activated' : 'deactivated'}.`,
      user,
    });
  } catch (error) {
    return next(error);
  }
};

exports.createAdminUser = async (req, res, next) => {
  try {
    const { fullName, email, phone, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!fullName || !normalizedEmail || !normalizedPhone || !password || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Valid full name, email, Indian phone number, and strong password (8+ chars) are required.',
      });
    }

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ success: false, message: 'This email is already registered.' });
    }

    const admin = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role: 'admin',
      termsAccepted: true,
    });

    return res.status(201).json({
      success: true,
      message: 'Authorized administrator account created.',
      user: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMentorsAdmin = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'all' ? { approvalStatus: status } : {};
    const mentors = await MentorProfile.find(filter)
      .populate('user', 'fullName email phone avatar isActive createdAt')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, mentors });
  } catch (error) {
    return next(error);
  }
};

exports.updateMentorApproval = async (req, res, next) => {
  try {
    const { approvalStatus, approvalRemarks } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid approval status.' });
    }

    const profile = await MentorProfile.findByIdAndUpdate(
      req.params.id,
      { approvalStatus, approvalRemarks: approvalRemarks || '' },
      { new: true }
    ).populate('user');

    if (!profile) return res.status(404).json({ success: false, message: 'Mentor profile not found.' });

    if (profile.user) {
      await createInAppNotification({
        userId: profile.user._id,
        category: 'account',
        title: `Mentor Application ${approvalStatus.toUpperCase()}`,
        message:
          approvalStatus === 'approved'
            ? 'Congratulations! Your CareerBridge mentor profile is approved and now visible to students.'
            : `Your mentor application status is now ${approvalStatus}. ${approvalRemarks || ''}`,
      });

      await sendEmail({
        userId: profile.user._id,
        to: profile.user.email,
        subject: `CareerBridge Mentor Application — ${approvalStatus.toUpperCase()}`,
        text: `Hi ${profile.user.fullName}, your mentor profile has been ${approvalStatus}. ${approvalRemarks || ''}`,
        category: 'account',
        userPreferences: profile.user.notificationPreferences,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Mentor profile ${approvalStatus}.`,
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getAllBookingsAdmin = async (_req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate('student', 'fullName email')
      .populate('mentor', 'fullName email')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, bookings });
  } catch (error) {
    return next(error);
  }
};

exports.getAllPaymentsAndDonationsAdmin = async (_req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 });
    const donations = await Donation.find()
      .populate('donor', 'fullName email')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, payments, donations });
  } catch (error) {
    return next(error);
  }
};

exports.getAnalyticsReports = async (_req, res, next) => {
  try {
    const [
      popularModulesAgg,
      testAttempts,
      bookings,
      payments,
      donations,
      usersByRole,
    ] = await Promise.all([
      LearningProgress.aggregate([
        { $group: { _id: '$module', learners: { $sum: 1 }, avgCompletion: { $avg: '$completionPercentage' } } },
        { $sort: { learners: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: 'modules',
            localField: '_id',
            foreignField: '_id',
            as: 'moduleInfo',
          },
        },
        { $unwind: { path: '$moduleInfo', preserveNullAndEmptyArrays: true } },
      ]),
      TestAttempt.find({ status: { $in: ['submitted', 'auto_submitted'] } }).populate('test', 'title type'),
      Booking.find(),
      Payment.find({ status: 'paid' }),
      Donation.find({ status: 'completed' }),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    ]);

    const avgStudentTestAccuracy =
      testAttempts.length > 0
        ? Math.round(testAttempts.reduce((sum, t) => sum + t.accuracy, 0) / testAttempts.length)
        : 0;

    const popularModules = popularModulesAgg.map((m) => ({
      title: m.moduleInfo?.title || 'Module',
      learners: m.learners,
      avgCompletion: Math.round(m.avgCompletion || 0),
    }));

    const bookingStatusCounts = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((s) => ({
      status: s,
      count: bookings.filter((b) => b.status === s).length,
    }));

    return res.status(200).json({
      success: true,
      reports: {
        usersByRole,
        popularModules,
        testParticipationCount: testAttempts.length,
        avgStudentTestAccuracy,
        bookingStatusCounts,
        totalPaymentRevenue: payments.reduce((s, p) => s + p.totalAmount, 0),
        totalDonationAmount: donations.reduce((s, d) => s + d.amount, 0),
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.sendAnnouncement = async (req, res, next) => {
  try {
    const { title, message, targetRole = 'all', sendEmailChannel = true, sendSmsChannel = false, isPromotional = false } = req.body;
    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required.' });
    }

    const filter = { isActive: true };
    if (targetRole !== 'all') filter.role = targetRole;
    const users = await User.find(filter);

    let inAppCount = 0;
    let emailSent = 0;
    let emailPreview = 0;
    let smsSent = 0;
    let smsPreview = 0;

    for (const u of users) {
      await createInAppNotification({
        userId: u._id,
        category: 'announcement',
        title,
        message,
      });
      inAppCount += 1;

      if (sendEmailChannel) {
        const resEmail = await sendEmail({
          userId: u._id,
          to: u.email,
          subject: `CareerBridge Announcement: ${title}`,
          text: message,
          category: 'announcement',
          isPromotional: Boolean(isPromotional),
          userPreferences: u.notificationPreferences,
        });
        if (resEmail.status === 'sent') emailSent += 1;
        if (resEmail.status === 'dev_preview') emailPreview += 1;
      }

      if (sendSmsChannel) {
        const resSms = await sendSMS({
          userId: u._id,
          to: u.phone,
          message: `CareerBridge: ${title} - ${message}`.slice(0, 160),
          category: 'announcement',
          isPromotional: Boolean(isPromotional),
          userPreferences: u.notificationPreferences,
        });
        if (resSms.status === 'sent') smsSent += 1;
        if (resSms.status === 'dev_preview') smsPreview += 1;
      }
    }

    return res.status(200).json({
      success: true,
      message: `Announcement processed for ${users.length} user(s).`,
      summary: { inAppCount, emailSent, emailPreview, smsSent, smsPreview },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getNotificationLogsAdmin = async (_req, res, next) => {
  try {
    const logs = await Notification.find()
      .populate('user', 'fullName email role')
      .sort({ createdAt: -1 })
      .limit(100);
    return res.status(200).json({ success: true, logs });
  } catch (error) {
    return next(error);
  }
};

exports.getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      user: req.user._id,
      channel: 'in_app',
    })
      .sort({ createdAt: -1 })
      .limit(30);
    return res.status(200).json({ success: true, notifications });
  } catch (error) {
    return next(error);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true, status: 'read' }
    );
    return res.status(200).json({ success: true });
  } catch (error) {
    return next(error);
  }
};
