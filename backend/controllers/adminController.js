const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const MentorProfile = require('../models/MentorProfile');
const Category = require('../models/Category');
const Module = require('../models/Module');
const Lesson = require('../models/Lesson');
const Resource = require('../models/Resource');
const Question = require('../models/Question');
const Quiz = require('../models/Quiz');
const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const Puzzle = require('../models/Puzzle');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Donation = require('../models/Donation');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const LearningProgress = require('../models/LearningProgress');
const { dispatchNotification } = require('../services/notificationService');
const { isSmtpConfigured } = require('../services/emailService');
const { getSmsConfigStatus } = require('../services/smsService');
const { isRazorpayConfigured } = require('../services/paymentService');
const { isAiConfigured } = require('../services/aiService');
const { slugify } = require('./learningController');

/**
 * GET /api/admin/overview
 * Real aggregated platform KPIs & analytics charts.
 */
exports.getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalMentors,
      pendingMentors,
      totalModules,
      totalQuizzes,
      totalTests,
      totalPuzzles,
      totalBookings,
      paidPayments,
      completedDonations,
      recentRegistrations,
      popularModulesAgg,
      testAttemptsAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'mentor' }),
      MentorProfile.countDocuments({ approvalStatus: 'pending' }),
      Module.countDocuments(),
      Quiz.countDocuments(),
      Test.countDocuments(),
      Puzzle.countDocuments(),
      Booking.countDocuments(),
      Payment.find({ status: 'paid' }).lean(),
      Donation.find({ status: 'completed' }).lean(),
      User.find().select('fullName email role isActive createdAt').sort({ createdAt: -1 }).limit(8).lean(),
      LearningProgress.aggregate([
        { $group: { _id: '$module', learners: { $sum: 1 } } },
        { $sort: { learners: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'modules', localField: '_id', foreignField: '_id', as: 'mod' } },
        { $unwind: '$mod' },
        { $project: { _id: 0, title: '$mod.title', learners: 1 } },
      ]),
      TestAttempt.aggregate([
        { $match: { status: { $in: ['submitted', 'auto_submitted'] } } },
        { $group: { _id: null, count: { $sum: 1 }, avgAccuracy: { $avg: '$accuracyPercent' } } },
      ]),
    ]);

    const totalRevenue = paidPayments.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
    const totalDonationsAmount = completedDonations.reduce((sum, d) => sum + (d.amount || 0), 0);

    // Registration breakdown by role for charts
    const roleBreakdown = [
      { name: 'Students', count: totalStudents },
      { name: 'Mentors', count: totalMentors },
    ];

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalMentors,
        pendingApprovals: pendingMentors,
        totalModules,
        totalQuizzes,
        totalTests,
        totalPuzzles,
        totalBookings,
        successfulPaymentsCount: paidPayments.length,
        totalRevenue,
        donationsCount: completedDonations.length,
        totalDonationsAmount,
        testParticipationCount: testAttemptsAgg[0]?.count || 0,
        averageStudentTestScore: Math.round(testAttemptsAgg[0]?.avgAccuracy || 0),
      },
      recentRegistrations,
      charts: {
        popularModules: popularModulesAgg,
        roleBreakdown,
      },
      integrationsStatus: {
        smtpConfigured: isSmtpConfigured(),
        sms: getSmsConfigStatus(),
        razorpayConfigured: isRazorpayConfigured(),
        aiConfigured: isAiConfigured(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/users
 */
exports.getUsers = async (req, res, next) => {
  try {
    const { role, search, status } = req.query;
    const filter = {};
    if (role && ['student', 'mentor', 'admin'].includes(role)) filter.role = role;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/users/:id/toggle-active
 */
exports.toggleUserActive = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own admin account.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    res.status(200).json({
      success: true,
      message: `User account ${user.isActive ? 'activated' : 'deactivated'}.`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/users/create-admin
 * Authorised existing admin can create another admin safely.
 */
exports.createAdminAccount = async (req, res, next) => {
  try {
    const { fullName, email, phone, password } = req.body;
    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'This email is already registered.' });
    }

    const admin = await User.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: req.normalizedPhone || phone,
      password,
      role: 'admin',
      acceptedTermsAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'New administrator account created.',
      admin: { id: admin._id, fullName: admin.fullName, email: admin.email, role: admin.role },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/mentors
 */
exports.getAllMentors = async (req, res, next) => {
  try {
    const mentors = await MentorProfile.find()
      .populate('user', 'fullName email phone isActive createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, mentors });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/mentors/:mentorProfileId/approval
 */
exports.updateMentorApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason = '' } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid approval status.' });
    }

    const profile = await MentorProfile.findByIdAndUpdate(
      req.params.mentorProfileId,
      { approvalStatus, rejectionReason },
      { new: true }
    ).populate('user', 'fullName email phone notificationPreferences');

    if (!profile) return res.status(404).json({ success: false, message: 'Mentor profile not found.' });

    if (profile.user) {
      await dispatchNotification({
        user: profile.user,
        eventType: 'mentor_approval_update',
        subject: `CareerBridge Mentor Application — ${approvalStatus.toUpperCase()}`,
        message:
          approvalStatus === 'approved'
            ? `Congratulations ${profile.user.fullName}! Your CareerBridge mentor profile has been approved and is now visible to students.`
            : `Your CareerBridge mentor application status is now: ${approvalStatus}. ${rejectionReason}`,
        sendEmailChannel: true,
        sendSmsChannel: true,
      });
    }

    res.status(200).json({
      success: true,
      message: `Mentor profile marked as ${approvalStatus}.`,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

// --- Categories, Modules & Lessons ---
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, order } = req.body;
    const category = await Category.create({
      name: name.trim(),
      slug: slugify(name),
      description: description || '',
      icon: icon || 'BookOpen',
      order: Number(order) || 0,
    });
    res.status(201).json({ success: true, message: 'Category created.', category });
  } catch (error) {
    next(error);
  }
};

exports.getAllModulesAdmin = async (req, res, next) => {
  try {
    const modules = await Module.find().populate('category', 'name').sort({ createdAt: -1 }).lean();
    const lessons = await Lesson.find().sort({ order: 1 }).lean();
    const lessonMap = {};
    lessons.forEach((l) => {
      const k = String(l.module);
      if (!lessonMap[k]) lessonMap[k] = [];
      lessonMap[k].push(l);
    });
    res.status(200).json({
      success: true,
      modules: modules.map((m) => ({ ...m, lessons: lessonMap[String(m._id)] || [] })),
    });
  } catch (error) {
    next(error);
  }
};

exports.createModule = async (req, res, next) => {
  try {
    const {
      category,
      title,
      shortDescription,
      learningObjectives,
      difficulty,
      estimatedDurationMinutes,
      summary,
      importantPoints,
      isPremium,
      price,
      isPublished,
    } = req.body;

    const mod = await Module.create({
      category,
      title: title.trim(),
      slug: `${slugify(title)}-${Date.now().toString(36)}`,
      shortDescription,
      learningObjectives: Array.isArray(learningObjectives)
        ? learningObjectives
        : String(learningObjectives || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      difficulty: difficulty || 'Beginner',
      estimatedDurationMinutes: Number(estimatedDurationMinutes) || 45,
      summary: summary || '',
      importantPoints: Array.isArray(importantPoints)
        ? importantPoints
        : String(importantPoints || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      isPremium: Boolean(isPremium),
      price: isPremium ? Number(price) || 199 : 0,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, message: 'Learning module created.', module: mod });
  } catch (error) {
    next(error);
  }
};

exports.updateModule = async (req, res, next) => {
  try {
    const mod = await Module.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!mod) return res.status(404).json({ success: false, message: 'Module not found.' });
    res.status(200).json({ success: true, message: 'Module updated.', module: mod });
  } catch (error) {
    next(error);
  }
};

exports.addLessonToModule = async (req, res, next) => {
  try {
    const { title, order, explanation, examples, formulas, importantPoints, summary, estimatedMinutes, imageUrl } = req.body;
    const mod = await Module.findById(req.params.moduleId);
    if (!mod) return res.status(404).json({ success: false, message: 'Module not found.' });

    const count = await Lesson.countDocuments({ module: mod._id });
    const lesson = await Lesson.create({
      module: mod._id,
      title,
      order: Number(order) || count + 1,
      explanation,
      examples: Array.isArray(examples) ? examples : [],
      formulas: Array.isArray(formulas) ? formulas : [],
      importantPoints: Array.isArray(importantPoints)
        ? importantPoints
        : String(importantPoints || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      summary: summary || '',
      estimatedMinutes: Number(estimatedMinutes) || 15,
      imageUrl: imageUrl || '',
    });

    res.status(201).json({ success: true, message: 'Lesson added to module.', lesson });
  } catch (error) {
    next(error);
  }
};

exports.deleteResource = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ success: false, message: 'Resource not found.' });
    if (resource.filePath && fs.existsSync(path.resolve(resource.filePath))) {
      fs.unlinkSync(path.resolve(resource.filePath));
    }
    await resource.deleteOne();
    res.status(200).json({ success: true, message: 'PDF resource deleted.' });
  } catch (error) {
    next(error);
  }
};

// --- Questions, Quizzes, Tests, Puzzles ---
exports.getQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find()
      .populate('category', 'name')
      .populate('module', 'title')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, questions });
  } catch (error) {
    next(error);
  }
};

exports.createQuestion = async (req, res, next) => {
  try {
    const { category, module, topic, difficulty, questionText, options, correctOptionIndex, explanation, marks } = req.body;
    const question = await Question.create({
      category,
      module: module || undefined,
      topic,
      difficulty: difficulty || 'Easy',
      questionText,
      options,
      correctOptionIndex: Number(correctOptionIndex),
      explanation,
      marks: Number(marks) || 1,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'MCQ added to question bank.', question });
  } catch (error) {
    next(error);
  }
};

exports.updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!question) return res.status(404).json({ success: false, message: 'Question not found.' });
    res.status(200).json({ success: true, message: 'Question updated.', question });
  } catch (error) {
    next(error);
  }
};

exports.deleteQuestion = async (req, res, next) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Question deleted.' });
  } catch (error) {
    next(error);
  }
};

exports.getQuizzesAdmin = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find().populate('category', 'name').sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, quizzes });
  } catch (error) {
    next(error);
  }
};

exports.createQuiz = async (req, res, next) => {
  try {
    const { title, category, topic, difficulty, description, questions, timeLimitMinutes } = req.body;
    const quiz = await Quiz.create({
      title,
      category,
      topic,
      difficulty: difficulty || 'Mixed',
      description: description || '',
      questions: questions || [],
      timeLimitMinutes: Number(timeLimitMinutes) || 15,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'Quiz created.', quiz });
  } catch (error) {
    next(error);
  }
};

exports.getTestsAdmin = async (req, res, next) => {
  try {
    const tests = await Test.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, tests });
  } catch (error) {
    next(error);
  }
};

exports.createTest = async (req, res, next) => {
  try {
    const { title, type, description, durationMinutes, totalMarks, questions, isPremium, price, isPublished } = req.body;
    const test = await Test.create({
      title,
      type,
      description: description || '',
      durationMinutes: Number(durationMinutes) || 30,
      totalMarks: Number(totalMarks) || (questions?.length || 10),
      questions: questions || [],
      isPremium: Boolean(isPremium),
      price: isPremium ? Number(price) || 149 : 0,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'Mock test created.', test });
  } catch (error) {
    next(error);
  }
};

exports.updateTest = async (req, res, next) => {
  try {
    const test = await Test.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!test) return res.status(404).json({ success: false, message: 'Test not found.' });
    res.status(200).json({ success: true, message: 'Mock test updated.', test });
  } catch (error) {
    next(error);
  }
};

exports.getPuzzlesAdmin = async (req, res, next) => {
  try {
    const puzzles = await Puzzle.find().select('+answer').sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, puzzles });
  } catch (error) {
    next(error);
  }
};

exports.createPuzzle = async (req, res, next) => {
  try {
    const { title, category, difficulty, prompt, hints, answer, explanation, points, isDailyPuzzle } = req.body;
    if (isDailyPuzzle) {
      await Puzzle.updateMany({ isDailyPuzzle: true }, { isDailyPuzzle: false });
    }
    const puzzle = await Puzzle.create({
      title,
      category,
      difficulty: difficulty || 'Easy',
      prompt,
      hints: Array.isArray(hints) ? hints : String(hints || '').split('\n').map((s) => s.trim()).filter(Boolean),
      answer,
      explanation,
      points: Number(points) || 20,
      isDailyPuzzle: Boolean(isDailyPuzzle),
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'Puzzle created.', puzzle });
  } catch (error) {
    next(error);
  }
};

exports.deletePuzzle = async (req, res, next) => {
  try {
    await Puzzle.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Puzzle deleted.' });
  } catch (error) {
    next(error);
  }
};

// --- Bookings, Payments, Donations, Reviews, Notifications ---
exports.getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate('student', 'fullName email')
      .populate('mentor', 'fullName email')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
};

exports.getAllPayments = async (req, res, next) => {
  try {
    const [payments, donations] = await Promise.all([
      Payment.find().populate('user', 'fullName email').sort({ createdAt: -1 }).lean(),
      Donation.find().sort({ createdAt: -1 }).lean(),
    ]);
    res.status(200).json({ success: true, payments, donations });
  } catch (error) {
    next(error);
  }
};

exports.getAllReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate('student', 'fullName email')
      .populate('mentor', 'fullName')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
};

exports.moderateReview = async (req, res, next) => {
  try {
    const { moderationStatus, moderationNote = '' } = req.body;
    if (!['approved', 'flagged', 'hidden'].includes(moderationStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid moderation status.' });
    }
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { moderationStatus, moderationNote },
      { new: true }
    );
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });

    // Recalculate mentor rating average from approved reviews
    const stats = await Review.aggregate([
      { $match: { mentorProfile: review.mentorProfile, moderationStatus: 'approved' } },
      { $group: { _id: '$mentorProfile', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await MentorProfile.findByIdAndUpdate(review.mentorProfile, {
      ratingAverage: stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0,
      ratingCount: stats[0] ? stats[0].count : 0,
    });

    res.status(200).json({ success: true, message: `Review marked as ${moderationStatus}.`, review });
  } catch (error) {
    next(error);
  }
};

exports.sendAnnouncement = async (req, res, next) => {
  try {
    const { targetRole = 'all', subject, message, sendEmail = true, sendSms = false } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'Subject and message are required.' });
    }

    const filter = { isActive: true };
    if (targetRole !== 'all') filter.role = targetRole;

    const users = await User.find(filter).limit(100);
    let sentCount = 0;
    let previewCount = 0;

    for (const u of users) {
      const results = await dispatchNotification({
        user: u,
        eventType: 'platform_announcement',
        subject,
        message,
        sendEmailChannel: Boolean(sendEmail),
        sendSmsChannel: Boolean(sendSms),
        isPromotional: false, // Platform announcements are transactional/important notices
      });
      if (results.some((r) => r.status === 'sent')) sentCount += 1;
      if (results.some((r) => r.status === 'preview_mode')) previewCount += 1;
    }

    res.status(200).json({
      success: true,
      message: `Announcement processed for ${users.length} users (${sentCount} delivered via provider, ${previewCount} in preview mode).`,
      recipientCount: users.length,
    });
  } catch (error) {
    next(error);
  }
};

exports.getNotificationLogs = async (req, res, next) => {
  try {
    const logs = await Notification.find()
      .populate('user', 'fullName email role')
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();
    res.status(200).json({ success: true, logs });
  } catch (error) {
    next(error);
  }
};
