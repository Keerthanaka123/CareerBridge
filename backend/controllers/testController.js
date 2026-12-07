const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const StudentProfile = require('../models/StudentProfile');

exports.getTests = async (req, res, next) => {
  try {
    const { type } = req.query;
    const filter = {};
    if (req.user?.role !== 'admin') filter.isAvailable = true;
    if (type && type !== 'All') filter.type = type;

    const tests = await Test.find(filter).sort({ createdAt: -1 });

    let unlockedIds = new Set();
    if (req.user?.role === 'student') {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      unlockedIds = new Set((profile?.unlockedPremiumTests || []).map((id) => id.toString()));
    }

    const enriched = tests.map((t) => ({
      _id: t._id,
      title: t.title,
      description: t.description,
      type: t.type,
      difficulty: t.difficulty,
      durationMinutes: t.durationMinutes,
      totalMarks: t.totalMarks,
      passingPercentage: t.passingPercentage,
      questionCount: t.questions.length,
      isPremium: t.isPremium,
      price: t.price,
      isAvailable: t.isAvailable,
      hasAccess: !t.isPremium || req.user?.role === 'admin' || unlockedIds.has(t._id.toString()),
    }));

    return res.status(200).json({ success: true, tests: enriched });
  } catch (error) {
    return next(error);
  }
};

exports.startTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id).populate({
      path: 'questions',
      select: '-correctOptionIndex -explanation',
    });

    if (!test || (!test.isAvailable && req.user.role !== 'admin')) {
      return res.status(404).json({ success: false, message: 'Mock test not found or unavailable.' });
    }

    if (test.isPremium && req.user.role === 'student') {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      const unlocked = profile?.unlockedPremiumTests.some(
        (id) => id.toString() === test._id.toString()
      );
      if (!unlocked) {
        return res.status(403).json({
          success: false,
          message: 'This is a premium mock test. Complete payment to unlock.',
        });
      }
    }

    const attempt = await TestAttempt.create({
      student: req.user._id,
      test: test._id,
      startedAt: new Date(),
      status: 'in_progress',
      maxScore: test.totalMarks,
    });

    return res.status(201).json({
      success: true,
      attemptId: attempt._id,
      startedAt: attempt.startedAt,
      test: {
        _id: test._id,
        title: test.title,
        type: test.type,
        durationMinutes: test.durationMinutes,
        totalMarks: test.totalMarks,
        questions: test.questions,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.submitTest = async (req, res, next) => {
  try {
    const { attemptId, answers = [], autoSubmitted = false } = req.body;
    const attempt = await TestAttempt.findOne({
      _id: attemptId,
      student: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Test attempt not found.' });
    }
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ success: false, message: 'This test attempt has already been submitted.' });
    }

    const test = await Test.findById(attempt.test).populate('questions');
    if (!test) return res.status(404).json({ success: false, message: 'Test not found.' });

    const now = new Date();
    const elapsedSeconds = Math.max(1, Math.round((now - attempt.startedAt) / 1000));
    const maxAllowedSeconds = test.durationMinutes * 60;
    const effectiveTimeTaken = Math.min(elapsedSeconds, maxAllowedSeconds);

    const ansMap = new Map(answers.map((a) => [String(a.questionId), a]));
    const topicStats = {};

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let totalScore = 0;
    let computedMaxScore = 0;

    const evaluatedAnswers = test.questions.map((q) => {
      const marks = q.marks || 1;
      computedMaxScore += marks;
      const submitted = ansMap.get(q._id.toString());
      const selectedIdx = submitted ? Number(submitted.selectedOptionIndex) : -1;
      const markedForReview = Boolean(submitted?.markedForReview);

      if (!topicStats[q.topic]) {
        topicStats[q.topic] = { topic: q.topic, total: 0, correct: 0 };
      }
      topicStats[q.topic].total += 1;

      let isCorrect = false;
      let marksAwarded = 0;
      if (selectedIdx === -1 || Number.isNaN(selectedIdx)) {
        unansweredCount += 1;
      } else if (selectedIdx === q.correctOptionIndex) {
        isCorrect = true;
        marksAwarded = marks;
        correctCount += 1;
        totalScore += marks;
        topicStats[q.topic].correct += 1;
      } else {
        incorrectCount += 1;
      }

      return {
        question: q._id,
        selectedOptionIndex: selectedIdx,
        markedForReview,
        isCorrect,
        marksAwarded,
      };
    });

    const totalQuestions = test.questions.length;
    const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const topicBreakdown = Object.values(topicStats).map((t) => ({
      topic: t.topic,
      total: t.total,
      correct: t.correct,
      accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
    }));

    const improvementSuggestions = [];
    for (const tb of topicBreakdown) {
      if (tb.accuracy < 60) {
        improvementSuggestions.push(
          `Focus on ${tb.topic} (${tb.accuracy}% accuracy). Review the corresponding Learning Academy module and solve medium-level MCQs.`
        );
      }
    }
    if (unansweredCount > 0) {
      improvementSuggestions.push(
        `You left ${unansweredCount} question(s) unanswered. Practise time management using timed Practice Zone sessions.`
      );
    }
    if (improvementSuggestions.length === 0) {
      improvementSuggestions.push(
        'Strong overall performance! Challenge yourself with Full-Length Placement tests and Hard puzzles.'
      );
    }

    attempt.submittedAt = now;
    attempt.status = autoSubmitted ? 'auto_submitted' : 'submitted';
    attempt.answers = evaluatedAnswers;
    attempt.totalScore = totalScore;
    attempt.maxScore = computedMaxScore || test.totalMarks;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.accuracy = accuracy;
    attempt.timeTakenSeconds = effectiveTimeTaken;
    attempt.topicBreakdown = topicBreakdown;
    attempt.improvementSuggestions = improvementSuggestions;

    await attempt.save();

    if (accuracy >= 75) {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      if (profile && !profile.badges.some((b) => b.name === 'Placement Ready')) {
        profile.badges.push({
          name: 'Placement Ready',
          description: 'Scored 75%+ accuracy in a CareerBridge Mock Test!',
        });
        await profile.save();
      }
    }

    return res.status(200).json({
      success: true,
      attempt,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMyTestAttempts = async (req, res, next) => {
  try {
    const attempts = await TestAttempt.find({
      student: req.user._id,
      status: { $in: ['submitted', 'auto_submitted'] },
    })
      .populate('test', 'title type durationMinutes totalMarks')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, attempts });
  } catch (error) {
    return next(error);
  }
};

exports.getTestAttemptDetails = async (req, res, next) => {
  try {
    const attempt = await TestAttempt.findOne({
      _id: req.params.attemptId,
      student: req.user._id,
    })
      .populate('test', 'title type durationMinutes totalMarks')
      .populate('answers.question', 'questionText options correctOptionIndex explanation topic');

    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Test attempt not found.' });
    }
    return res.status(200).json({ success: true, attempt });
  } catch (error) {
    return next(error);
  }
};

exports.createTest = async (req, res, next) => {
  try {
    const test = await Test.create({
      ...req.body,
      createdBy: req.user._id,
    });
    return res.status(201).json({ success: true, test });
  } catch (error) {
    return next(error);
  }
};

exports.updateTest = async (req, res, next) => {
  try {
    const test = await Test.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!test) return res.status(404).json({ success: false, message: 'Test not found.' });
    return res.status(200).json({ success: true, test });
  } catch (error) {
    return next(error);
  }
};

exports.deleteTest = async (req, res, next) => {
  try {
    const test = await Test.findByIdAndDelete(req.params.id);
    if (!test) return res.status(404).json({ success: false, message: 'Test not found.' });
    return res.status(200).json({ success: true, message: 'Mock test deleted.' });
  } catch (error) {
    return next(error);
  }
};
