const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const LearningProgress = require('../models/LearningProgress');
const Module = require('../models/Module');
const QuizAttempt = require('../models/QuizAttempt');
const TestAttempt = require('../models/TestAttempt');
const Booking = require('../models/Booking');
const Puzzle = require('../models/Puzzle');

/**
 * GET /api/student/dashboard
 * Computes real student dashboard metrics, charts, upcoming sessions, recent activity,
 * recommended modules, daily challenge, and badges from MongoDB.
 */
exports.getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    let profile = await StudentProfile.findOne({ user: userId })
      .populate('downloadedResources.resource', 'title fileName createdAt')
      .lean();

    if (!profile) {
      profile = await StudentProfile.create({ user: userId });
    }

    const [
      totalPublishedModules,
      progressDocs,
      quizAttempts,
      testAttempts,
      upcomingBookings,
      dailyPuzzle,
    ] = await Promise.all([
      Module.countDocuments({ isPublished: true }),
      LearningProgress.find({ user: userId })
        .populate('module', 'title difficulty category')
        .sort({ updatedAt: -1 })
        .lean(),
      QuizAttempt.find({ user: userId }).sort({ createdAt: -1 }).lean(),
      TestAttempt.find({ user: userId, status: { $in: ['submitted', 'auto_submitted'] } })
        .populate('test', 'title type')
        .sort({ createdAt: -1 })
        .lean(),
      Booking.find({
        student: userId,
        status: { $in: ['pending', 'confirmed'] },
      })
        .populate('mentor', 'fullName email')
        .sort({ date: 1, startTime: 1 })
        .limit(5)
        .lean(),
      Puzzle.findOne({ isPublished: true, isDailyPuzzle: true })
        .select('-answer -acceptedAliases')
        .lean(),
    ]);

    const completedModulesCount = progressDocs.filter((p) => p.isCompleted).length;
    const overallLearningProgress =
      totalPublishedModules > 0
        ? Math.round(
            progressDocs.reduce((sum, p) => sum + (p.progressPercent || 0), 0) / totalPublishedModules
          )
        : 0;

    const quizzesAttemptedCount = quizAttempts.length;
    const allScores = [
      ...quizAttempts.map((q) => q.scorePercent),
      ...testAttempts.map((t) => t.accuracyPercent),
    ];
    const averageScore =
      allScores.length > 0
        ? Math.round(allScores.reduce((sum, s) => sum + s, 0) / allScores.length)
        : 0;

    // Recommended modules: published modules the student hasn't completed yet
    const completedModuleIds = progressDocs
      .filter((p) => p.isCompleted && p.module)
      .map((p) => p.module._id);
    const recommendedModules = await Module.find({
      isPublished: true,
      _id: { $nin: completedModuleIds },
    })
      .populate('category', 'name')
      .limit(4)
      .lean();

    // Recent activity feed
    const recentActivity = [];
    progressDocs.slice(0, 3).forEach((p) => {
      if (p.module) {
        recentActivity.push({
          type: 'module',
          title: `${p.isCompleted ? 'Completed' : 'Studied'} ${p.module.title}`,
          detail: `${p.progressPercent}% progress`,
          date: p.updatedAt,
        });
      }
    });
    quizAttempts.slice(0, 3).forEach((q) => {
      recentActivity.push({
        type: 'quiz',
        title: `Quiz: ${q.topic}`,
        detail: `Scored ${q.scorePercent}% (${q.correctCount}/${q.totalQuestions})`,
        date: q.createdAt,
      });
    });
    testAttempts.slice(0, 3).forEach((t) => {
      if (t.test) {
        recentActivity.push({
          type: 'test',
          title: `Mock Test: ${t.test.title}`,
          detail: `${t.accuracyPercent}% accuracy`,
          date: t.createdAt,
        });
      }
    });
    recentActivity.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Chart data: recent test & quiz trend
    const scoreTrend = [
      ...quizAttempts.slice(0, 6).map((q) => ({
        label: q.topic.slice(0, 14),
        score: q.scorePercent,
        kind: 'Quiz',
        date: q.createdAt,
      })),
      ...testAttempts.slice(0, 6).map((t) => ({
        label: (t.test?.title || 'Mock Test').slice(0, 14),
        score: t.accuracyPercent,
        kind: 'Test',
        date: t.createdAt,
      })),
    ]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-8);

    const moduleProgressChart = progressDocs
      .filter((p) => p.module)
      .slice(0, 6)
      .map((p) => ({
        name: p.module.title.slice(0, 18),
        progress: p.progressPercent,
      }));

    res.status(200).json({
      success: true,
      stats: {
        modulesCompleted: completedModulesCount,
        totalModules: totalPublishedModules,
        currentLearningProgress: overallLearningProgress,
        quizzesAttempted: quizzesAttemptedCount,
        testsAttempted: testAttempts.length,
        averageTestScore: averageScore,
        points: profile.points || 0,
        puzzlesSolved: (profile.puzzleCompletions || []).length,
      },
      upcomingBookings,
      recentActivity: recentActivity.slice(0, 6),
      recommendedModules,
      dailyChallenge: dailyPuzzle,
      badges: profile.badges || [],
      charts: {
        scoreTrend,
        moduleProgressChart,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/student/performance
 * Detailed analytics: tests, quizzes, avg, highest, strong/weak topics, progress over time.
 */
exports.getPerformanceAnalytics = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [quizAttempts, testAttempts, progressDocs, totalModules] = await Promise.all([
      QuizAttempt.find({ user: userId }).sort({ createdAt: 1 }).lean(),
      TestAttempt.find({ user: userId, status: { $in: ['submitted', 'auto_submitted'] } })
        .populate('test', 'title type')
        .sort({ createdAt: 1 })
        .lean(),
      LearningProgress.find({ user: userId }).populate('module', 'title').lean(),
      Module.countDocuments({ isPublished: true }),
    ]);

    const allScores = [
      ...quizAttempts.map((q) => q.scorePercent),
      ...testAttempts.map((t) => t.accuracyPercent),
    ];

    const averageScore =
      allScores.length > 0
        ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
        : 0;
    const highestScore = allScores.length > 0 ? Math.max(...allScores) : 0;

    // Aggregate topic strengths and weaknesses across quizzes & test breakdowns
    const topicAcc = {};
    quizAttempts.forEach((q) => {
      if (!topicAcc[q.topic]) topicAcc[q.topic] = { total: 0, count: 0 };
      topicAcc[q.topic].total += q.scorePercent;
      topicAcc[q.topic].count += 1;
    });
    testAttempts.forEach((t) => {
      (t.topicBreakdown || []).forEach((tb) => {
        if (!topicAcc[tb.topic]) topicAcc[tb.topic] = { total: 0, count: 0 };
        topicAcc[tb.topic].total += tb.accuracyPercent;
        topicAcc[tb.topic].count += 1;
      });
    });

    const topicSummaries = Object.entries(topicAcc).map(([topic, data]) => ({
      topic,
      averageAccuracy: Math.round(data.total / data.count),
      attempts: data.count,
    }));

    const strongTopics = topicSummaries
      .filter((t) => t.averageAccuracy >= 70)
      .sort((a, b) => b.averageAccuracy - a.averageAccuracy);
    const weakTopics = topicSummaries
      .filter((t) => t.averageAccuracy < 70)
      .sort((a, b) => a.averageAccuracy - b.averageAccuracy);

    const timeline = [
      ...quizAttempts.map((q) => ({
        date: new Date(q.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        score: q.scorePercent,
        title: q.topic,
        kind: 'Quiz',
        rawDate: q.createdAt,
      })),
      ...testAttempts.map((t) => ({
        date: new Date(t.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        score: t.accuracyPercent,
        title: t.test?.title || 'Mock Test',
        kind: 'Mock Test',
        rawDate: t.createdAt,
      })),
    ].sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate));

    const completedModules = progressDocs.filter((p) => p.isCompleted).length;
    const moduleCompletionPercent =
      totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

    res.status(200).json({
      success: true,
      summary: {
        testsAttempted: testAttempts.length,
        quizzesCompleted: quizAttempts.length,
        averageScore,
        highestScore,
        completedModules,
        totalModules,
        moduleCompletionPercent,
      },
      strongTopics,
      weakTopics,
      topicSummaries,
      timeline,
      recentTests: testAttempts.slice(-10).reverse(),
      recentQuizzes: quizAttempts.slice(-10).reverse(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/student/profile
 */
exports.getProfile = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id }).lean();
    res.status(200).json({
      success: true,
      user: req.user,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/student/profile
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { fullName, college, degree, branch, graduationYear, skills, careerGoal, bio } = req.body;

    if (fullName && fullName.trim().length >= 3 && fullName.trim().length <= 50) {
      await User.findByIdAndUpdate(req.user._id, { fullName: fullName.trim() });
    }

    const parsedSkills = Array.isArray(skills)
      ? skills
      : typeof skills === 'string'
      ? skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const updateData = {};
    if (college !== undefined) updateData.college = college;
    if (degree !== undefined) updateData.degree = degree;
    if (branch !== undefined) updateData.branch = branch;
    if (graduationYear !== undefined && graduationYear !== '') {
      updateData.graduationYear = Number(graduationYear);
    }
    if (parsedSkills !== undefined) updateData.skills = parsedSkills;
    if (careerGoal !== undefined) updateData.careerGoal = careerGoal;
    if (bio !== undefined) updateData.bio = bio;

    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      updateData,
      { new: true, upsert: true }
    );

    const updatedUser = await User.findById(req.user._id).select('-password');
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/student/downloads
 */
exports.getMyDownloads = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id })
      .populate({
        path: 'downloadedResources.resource',
        populate: { path: 'module', select: 'title' },
      })
      .lean();

    const downloads = (profile?.downloadedResources || [])
      .filter((d) => d.resource)
      .reverse();

    res.status(200).json({ success: true, downloads });
  } catch (error) {
    next(error);
  }
};
