const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const LearningProgress = require('../models/LearningProgress');
const Module = require('../models/Module');
const QuizAttempt = require('../models/QuizAttempt');
const TestAttempt = require('../models/TestAttempt');
const Booking = require('../models/Booking');
const Puzzle = require('../models/Puzzle');

exports.getStudentDashboard = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    let profile = await StudentProfile.findOne({ user: studentId });
    if (!profile) {
      profile = await StudentProfile.create({ user: studentId });
    }

    const [
      progressList,
      totalPublishedModules,
      quizAttempts,
      testAttempts,
      upcomingBookings,
      dailyPuzzle,
      recommendedModules,
    ] = await Promise.all([
      LearningProgress.find({ student: studentId }).populate('module', 'title difficulty'),
      Module.countDocuments({ isPublished: true }),
      QuizAttempt.find({ student: studentId }).sort({ createdAt: -1 }),
      TestAttempt.find({ student: studentId, status: { $in: ['submitted', 'auto_submitted'] } })
        .populate('test', 'title type')
        .sort({ createdAt: -1 }),
      Booking.find({
        student: studentId,
        status: { $in: ['pending', 'confirmed'] },
      })
        .populate('mentor', 'fullName avatar')
        .sort({ date: 1 })
        .limit(5),
      Puzzle.findOne({ isDailyPuzzle: true, isPublished: true }).select('title category difficulty points'),
      Module.find({ isPublished: true })
        .populate('category', 'name')
        .sort({ createdAt: -1 })
        .limit(4),
    ]);

    const completedModulesCount = progressList.filter((p) => p.isCompleted).length;
    const avgLearningProgress =
      totalPublishedModules > 0
        ? Math.round(
            progressList.reduce((acc, p) => acc + p.completionPercentage, 0) /
              totalPublishedModules
          )
        : 0;

    const avgTestScore =
      testAttempts.length > 0
        ? Math.round(
            testAttempts.reduce((acc, t) => acc + t.accuracy, 0) / testAttempts.length
          )
        : 0;

    const recentActivity = [
      ...quizAttempts.slice(0, 3).map((q) => ({
        type: 'quiz',
        title: `Completed ${q.topic} Quiz (${q.scorePercentage}%)`,
        date: q.createdAt,
      })),
      ...testAttempts.slice(0, 3).map((t) => ({
        type: 'test',
        title: `Completed ${t.test?.title || 'Mock Test'} (${t.accuracy}% accuracy)`,
        date: t.createdAt,
      })),
      ...progressList.slice(0, 3).map((p) => ({
        type: 'module',
        title: `${p.module?.title || 'Module'} — ${p.completionPercentage}% completed`,
        date: p.lastAccessedAt,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6);

    const performanceSeries = [
      ...testAttempts
        .slice(0, 6)
        .reverse()
        .map((t, idx) => ({
          name: t.test?.title?.slice(0, 14) || `Test ${idx + 1}`,
          score: t.accuracy,
          kind: 'Mock Test',
        })),
      ...quizAttempts
        .slice(0, 6)
        .reverse()
        .map((q, idx) => ({
          name: `${q.topic?.slice(0, 12) || 'Quiz'} #${idx + 1}`,
          score: q.scorePercentage,
          kind: 'Quiz',
        })),
    ];

    const moduleProgressSeries = progressList.slice(0, 6).map((p) => ({
      name: p.module?.title?.slice(0, 16) || 'Module',
      completion: p.completionPercentage,
    }));

    return res.status(200).json({
      success: true,
      stats: {
        modulesCompleted: completedModulesCount,
        totalPublishedModules,
        currentLearningProgress: avgLearningProgress,
        quizzesAttempted: quizAttempts.length,
        averageTestScore: avgTestScore,
        upcomingSessionsCount: upcomingBookings.length,
        puzzlePoints: profile.puzzlePoints || 0,
      },
      upcomingSessions: upcomingBookings,
      recentActivity,
      recommendedModules,
      dailyChallenge: dailyPuzzle
        ? {
            ...dailyPuzzle.toObject(),
            isSolved: profile.solvedPuzzles.some(
              (id) => id.toString() === dailyPuzzle._id.toString()
            ),
          }
        : null,
      badges: profile.badges || [],
      charts: {
        performanceSeries,
        moduleProgressSeries,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getPerformanceAnalytics = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const [testAttempts, quizAttempts, progressList, totalModules] = await Promise.all([
      TestAttempt.find({ student: studentId, status: { $in: ['submitted', 'auto_submitted'] } })
        .populate('test', 'title type')
        .sort({ createdAt: 1 }),
      QuizAttempt.find({ student: studentId }).sort({ createdAt: 1 }),
      LearningProgress.find({ student: studentId }).populate('module', 'title'),
      Module.countDocuments({ isPublished: true }),
    ]);

    const allScores = [
      ...testAttempts.map((t) => t.accuracy),
      ...quizAttempts.map((q) => q.scorePercentage),
    ];
    const averageScore =
      allScores.length > 0
        ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
        : 0;
    const highestScore = allScores.length > 0 ? Math.max(...allScores) : 0;

    // Aggregate topic strengths & weaknesses
    const topicMap = {};
    for (const q of quizAttempts) {
      const t = q.topic || 'General';
      if (!topicMap[t]) topicMap[t] = { topic: t, sum: 0, count: 0 };
      topicMap[t].sum += q.scorePercentage;
      topicMap[t].count += 1;
    }
    for (const test of testAttempts) {
      for (const tb of test.topicBreakdown || []) {
        if (!topicMap[tb.topic]) topicMap[tb.topic] = { topic: tb.topic, sum: 0, count: 0 };
        topicMap[tb.topic].sum += tb.accuracy;
        topicMap[tb.topic].count += 1;
      }
    }

    const topicAnalytics = Object.values(topicMap).map((item) => ({
      topic: item.topic,
      averageAccuracy: Math.round(item.sum / item.count),
      attempts: item.count,
    }));

    const strongTopics = topicAnalytics.filter((t) => t.averageAccuracy >= 70);
    const weakTopics = topicAnalytics.filter((t) => t.averageAccuracy < 60);

    const progressOverTime = [
      ...quizAttempts.map((q) => ({
        date: new Date(q.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        score: q.scorePercentage,
        type: 'Quiz',
      })),
      ...testAttempts.map((t) => ({
        date: new Date(t.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        score: t.accuracy,
        type: 'Mock Test',
      })),
    ];

    const completedModules = progressList.filter((p) => p.isCompleted).length;
    const moduleCompletionRate =
      totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

    return res.status(200).json({
      success: true,
      summary: {
        testsAttempted: testAttempts.length,
        quizzesCompleted: quizAttempts.length,
        averageScore,
        highestScore,
        completedModules,
        totalModules,
        moduleCompletionRate,
      },
      strongTopics,
      weakTopics,
      topicAnalytics,
      progressOverTime,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getStudentProfile = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ user: req.user._id }).populate(
      'user',
      'fullName email phone avatar notificationPreferences'
    );
    if (!profile) {
      profile = await StudentProfile.create({ user: req.user._id });
      profile = await StudentProfile.findById(profile._id).populate(
        'user',
        'fullName email phone avatar notificationPreferences'
      );
    }
    return res.status(200).json({ success: true, profile });
  } catch (error) {
    return next(error);
  }
};

exports.updateStudentProfile = async (req, res, next) => {
  try {
    const {
      fullName,
      college,
      degree,
      branch,
      graduationYear,
      skills,
      careerGoal,
      bio,
      linkedInUrl,
      githubUrl,
    } = req.body;

    if (fullName && fullName.trim().length >= 3) {
      await User.findByIdAndUpdate(req.user._id, { fullName: fullName.trim() });
    }

    const updateDoc = {};
    if (college !== undefined) updateDoc.college = college;
    if (degree !== undefined) updateDoc.degree = degree;
    if (branch !== undefined) updateDoc.branch = branch;
    if (graduationYear !== undefined) updateDoc.graduationYear = Number(graduationYear) || undefined;
    if (Array.isArray(skills)) updateDoc.skills = skills;
    if (careerGoal !== undefined) updateDoc.careerGoal = careerGoal;
    if (bio !== undefined) updateDoc.bio = bio;
    if (linkedInUrl !== undefined) updateDoc.linkedInUrl = linkedInUrl;
    if (githubUrl !== undefined) updateDoc.githubUrl = githubUrl;

    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      updateDoc,
      { new: true, upsert: true }
    ).populate('user', 'fullName email phone avatar notificationPreferences');

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

exports.uploadStudentAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a valid image file.' });
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await User.findByIdAndUpdate(req.user._id, { avatar: avatarUrl });
    return res.status(200).json({
      success: true,
      message: 'Profile picture updated.',
      avatar: avatarUrl,
    });
  } catch (error) {
    return next(error);
  }
};
