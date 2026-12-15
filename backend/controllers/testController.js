const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const StudentProfile = require('../models/StudentProfile');

/**
 * GET /api/tests
 * Lists published mock tests with user's unlock status and past attempt count.
 */
exports.getTests = async (req, res, next) => {
  try {
    const { type } = req.query;
    const filter = { isPublished: true };
    if (type) filter.type = type;

    const tests = await Test.find(filter)
      .select('-questions')
      .sort({ createdAt: -1 })
      .lean();

    let unlockedIds = new Set();
    let hasPremiumPass = false;
    let attemptMap = {};

    if (req.user) {
      if (req.user.role === 'student') {
        const sp = await StudentProfile.findOne({ user: req.user._id }).lean();
        hasPremiumPass = Boolean(sp?.premiumAccess?.hasPremiumPass);
        (sp?.premiumAccess?.unlockedTests || []).forEach((id) => unlockedIds.add(String(id)));
      } else {
        hasPremiumPass = true;
      }

      const attempts = await TestAttempt.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .lean();
      attempts.forEach((att) => {
        const tid = String(att.test);
        if (!attemptMap[tid]) attemptMap[tid] = [];
        attemptMap[tid].push({
          _id: att._id,
          status: att.status,
          totalScore: att.totalScore,
          maxScore: att.maxScore,
          accuracyPercent: att.accuracyPercent,
          createdAt: att.createdAt,
        });
      });
    }

    const fullTests = await Test.find(filter).select('questions').lean();
    const qCountMap = {};
    fullTests.forEach((t) => {
      qCountMap[String(t._id)] = t.questions.length;
    });

    const data = tests.map((t) => ({
      ...t,
      questionCount: qCountMap[String(t._id)] || 0,
      hasAccess: !t.isPremium || hasPremiumPass || unlockedIds.has(String(t._id)),
      userAttempts: attemptMap[String(t._id)] || [],
    }));

    res.status(200).json({ success: true, tests: data });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/tests/:id/start
 * Starts (or resumes) a timed mock test attempt without exposing correct answers.
 */
exports.startTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id).populate(
      'questions',
      'topic difficulty questionText options marks'
    );

    if (!test || !test.isPublished) {
      return res.status(404).json({ success: false, message: 'Mock test not found.' });
    }

    // Enforce premium access check
    if (test.isPremium && req.user.role === 'student') {
      const sp = await StudentProfile.findOne({ user: req.user._id });
      const unlocked =
        sp?.premiumAccess?.hasPremiumPass ||
        sp?.premiumAccess?.unlockedTests?.some((id) => String(id) === String(test._id));
      if (!unlocked) {
        return res.status(403).json({
          success: false,
          message: 'This is a premium mock test. Please complete payment to unlock it.',
        });
      }
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + test.durationMinutes * 60 * 1000);

    const attempt = await TestAttempt.create({
      user: req.user._id,
      test: test._id,
      status: 'in_progress',
      startedAt: now,
      expiresAt,
      maxScore: test.totalMarks,
      answers: test.questions.map((q) => ({
        question: q._id,
        selectedOptionIndex: -1,
        markedForReview: false,
      })),
    });

    res.status(201).json({
      success: true,
      attemptId: attempt._id,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      test: {
        _id: test._id,
        title: test.title,
        type: test.type,
        durationMinutes: test.durationMinutes,
        totalMarks: test.totalMarks,
        instructions: test.instructions,
        questions: test.questions,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/tests/attempts/:attemptId/submit
 * Strictly grades answers on the server, calculates topic-wise breakdown & improvement tips.
 */
exports.submitTestAttempt = async (req, res, next) => {
  try {
    const { answers = [], isAutoSubmit = false } = req.body;
    const attempt = await TestAttempt.findById(req.params.attemptId);

    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Test attempt not found.' });
    }
    if (String(attempt.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Unauthorized test attempt access.' });
    }
    if (attempt.status !== 'in_progress') {
      const populatedExisting = await TestAttempt.findById(attempt._id)
        .populate('test', 'title type durationMinutes totalMarks passingPercent')
        .populate('answers.question', 'topic difficulty questionText options correctOptionIndex explanation marks');
      return res.status(200).json({
        success: true,
        alreadySubmitted: true,
        attempt: populatedExisting,
      });
    }

    const test = await Test.findById(attempt.test).populate('questions');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Associated test no longer exists.' });
    }

    // Map submitted answers by questionId
    const submittedMap = {};
    if (Array.isArray(answers)) {
      answers.forEach((a) => {
        submittedMap[String(a.questionId)] = {
          selectedOptionIndex: Number(a.selectedOptionIndex),
          markedForReview: Boolean(a.markedForReview),
        };
      });
    }

    let totalScore = 0;
    let maxScore = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    const topicStats = {};
    const gradedAnswers = [];

    for (const q of test.questions) {
      const qMarks = q.marks || 1;
      maxScore += qMarks;
      const submitted = submittedMap[String(q._id)] || { selectedOptionIndex: -1, markedForReview: false };
      const selected = Number.isNaN(submitted.selectedOptionIndex) ? -1 : submitted.selectedOptionIndex;

      if (!topicStats[q.topic]) {
        topicStats[q.topic] = { topic: q.topic, correct: 0, total: 0 };
      }
      topicStats[q.topic].total += 1;

      let isCorrect = false;
      let marksAwarded = 0;

      if (selected === -1 || selected === null || selected === undefined) {
        unansweredCount += 1;
      } else if (selected === q.correctOptionIndex) {
        isCorrect = true;
        marksAwarded = qMarks;
        totalScore += qMarks;
        correctCount += 1;
        topicStats[q.topic].correct += 1;
      } else {
        incorrectCount += 1;
      }

      gradedAnswers.push({
        question: q._id,
        selectedOptionIndex: selected,
        markedForReview: Boolean(submitted.markedForReview),
        isCorrect,
        marksAwarded,
      });
    }

    const totalQuestions = test.questions.length;
    const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const now = new Date();
    const rawElapsedSeconds = Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000);
    const maxAllowedSeconds = test.durationMinutes * 60;
    const timeTakenSeconds = Math.min(Math.max(1, rawElapsedSeconds), maxAllowedSeconds);

    const topicBreakdown = Object.values(topicStats).map((t) => ({
      ...t,
      accuracyPercent: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
    }));

    const improvementSuggestions = [];
    const weakTopics = topicBreakdown.filter((t) => t.accuracyPercent < 60).map((t) => t.topic);
    if (weakTopics.length > 0) {
      improvementSuggestions.push(
        `Focus on strengthening: ${weakTopics.join(', ')} using Learning Academy notes and Practice Zone.`
      );
    }
    if (unansweredCount > Math.ceil(totalQuestions * 0.2)) {
      improvementSuggestions.push(
        'Improve time management by attempting easier questions first and flagging lengthy problems for review.'
      );
    }
    if (accuracyPercent >= 80) {
      improvementSuggestions.push(
        'Strong performance! Challenge yourself with Hard-level quizzes or book a mock interview with a mentor.'
      );
    } else if (improvementSuggestions.length === 0) {
      improvementSuggestions.push(
        'Review explanations for incorrect answers and re-attempt topic quizzes to push accuracy above 80%.'
      );
    }

    attempt.status = isAutoSubmit || now > attempt.expiresAt ? 'auto_submitted' : 'submitted';
    attempt.submittedAt = now;
    attempt.answers = gradedAnswers;
    attempt.totalScore = totalScore;
    attempt.maxScore = maxScore;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.accuracyPercent = accuracyPercent;
    attempt.timeTakenSeconds = timeTakenSeconds;
    attempt.topicBreakdown = topicBreakdown;
    attempt.improvementSuggestions = improvementSuggestions;

    await attempt.save();

    if (req.user.role === 'student' && correctCount > 0) {
      await StudentProfile.findOneAndUpdate(
        { user: req.user._id },
        { $inc: { points: correctCount * 10 } }
      );
    }

    const populatedAttempt = await TestAttempt.findById(attempt._id)
      .populate('test', 'title type durationMinutes totalMarks passingPercent')
      .populate('answers.question', 'topic difficulty questionText options correctOptionIndex explanation marks');

    res.status(200).json({
      success: true,
      attempt: populatedAttempt,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tests/attempts/:attemptId
 */
exports.getTestAttemptResult = async (req, res, next) => {
  try {
    const attempt = await TestAttempt.findById(req.params.attemptId)
      .populate('test', 'title type durationMinutes totalMarks passingPercent')
      .populate('answers.question', 'topic difficulty questionText options correctOptionIndex explanation marks');

    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Test attempt not found.' });
    }
    if (String(attempt.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    if (attempt.status === 'in_progress') {
      return res.status(400).json({ success: false, message: 'Test has not been submitted yet.' });
    }

    res.status(200).json({ success: true, attempt });
  } catch (error) {
    next(error);
  }
};
