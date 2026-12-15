const Question = require('../models/Question');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const StudentProfile = require('../models/StudentProfile');

/**
 * GET /api/practice/topics
 * Returns distinct topics & difficulty counts grouped by category.
 */
exports.getPracticeTopics = async (req, res, next) => {
  try {
    const { categoryId } = req.query;
    const match = {};
    if (categoryId) {
      const mongoose = require('mongoose');
      match.category = new mongoose.Types.ObjectId(categoryId);
    }

    const topics = await Question.aggregate([
      { $match: match },
      {
        $group: {
          _id: { category: '$category', topic: '$topic' },
          totalQuestions: { $sum: 1 },
          easyCount: { $sum: { $cond: [{ $eq: ['$difficulty', 'Easy'] }, 1, 0] } },
          mediumCount: { $sum: { $cond: [{ $eq: ['$difficulty', 'Medium'] }, 1, 0] } },
          hardCount: { $sum: { $cond: [{ $eq: ['$difficulty', 'Hard'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id.category',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      { $unwind: '$categoryInfo' },
      {
        $project: {
          _id: 0,
          categoryId: '$_id.category',
          categoryName: '$categoryInfo.name',
          topic: '$_id.topic',
          totalQuestions: 1,
          easyCount: 1,
          mediumCount: 1,
          hardCount: 1,
        },
      },
      { $sort: { categoryName: 1, topic: 1 } },
    ]);

    const quizzes = await Quiz.find({ isPublished: true })
      .populate('category', 'name')
      .select('-questions')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, topics, quizzes });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/practice/start
 * Fetches sanitized practice MCQs (NO correctOptionIndex or explanation exposed pre-submit).
 */
exports.startPracticeQuiz = async (req, res, next) => {
  try {
    const { quizId, categoryId, topic, difficulty, limit = 10, mode = 'topic' } = req.body;

    let questions = [];
    let quizTitle = topic || 'Practice Quiz';

    if (quizId) {
      const quiz = await Quiz.findById(quizId).populate(
        'questions',
        'category topic difficulty questionText options marks'
      );
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }
      questions = quiz.questions;
      quizTitle = quiz.title;
    } else {
      const filter = {};
      if (categoryId) filter.category = categoryId;
      if (topic && mode !== 'random') filter.topic = topic;
      if (difficulty && difficulty !== 'Mixed') filter.difficulty = difficulty;

      const count = Math.min(Number(limit) || 10, 30);
      const allMatches = await Question.find(filter)
        .select('category topic difficulty questionText options marks')
        .lean();

      // Shuffle cleanly for random/practice variety
      questions = allMatches.sort(() => Math.random() - 0.5).slice(0, count);
    }

    if (questions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No practice questions matched your selected filters.',
      });
    }

    res.status(200).json({
      success: true,
      quizTitle,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/practice/check-question
 * Instant single-question feedback for Practice Mode (validates server-side).
 */
exports.checkSingleQuestion = async (req, res, next) => {
  try {
    const { questionId, selectedOptionIndex } = req.body;
    const question = await Question.findById(questionId).lean();
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found.' });
    }

    const isCorrect = Number(selectedOptionIndex) === question.correctOptionIndex;
    res.status(200).json({
      success: true,
      isCorrect,
      correctOptionIndex: question.correctOptionIndex,
      explanation: question.explanation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/practice/submit
 * Server-side quiz grading, explanation reveal, and QuizAttempt persistence.
 */
exports.submitPracticeQuiz = async (req, res, next) => {
  try {
    const { quizId, categoryId, topic, difficulty, answers = [], timeTakenSeconds = 0 } = req.body;
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'Please submit at least one answer.' });
    }

    const questionIds = answers.map((a) => a.questionId);
    const dbQuestions = await Question.find({ _id: { $in: questionIds } }).lean();
    const qMap = {};
    dbQuestions.forEach((q) => {
      qMap[String(q._id)] = q;
    });

    let correctCount = 0;
    const gradedAnswers = [];
    const reviewItems = [];

    for (const ans of answers) {
      const q = qMap[String(ans.questionId)];
      if (!q) continue;
      const selected = Number(ans.selectedOptionIndex);
      const isCorrect = selected === q.correctOptionIndex;
      if (isCorrect) correctCount += 1;

      gradedAnswers.push({
        question: q._id,
        selectedOptionIndex: Number.isNaN(selected) ? -1 : selected,
        isCorrect,
      });

      reviewItems.push({
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        selectedOptionIndex: Number.isNaN(selected) ? -1 : selected,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        explanation: q.explanation,
      });
    }

    const totalQuestions = gradedAnswers.length;
    const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const attempt = await QuizAttempt.create({
      user: req.user._id,
      quiz: quizId || undefined,
      category: categoryId || dbQuestions[0]?.category || undefined,
      topic: topic || dbQuestions[0]?.topic || 'Mixed Practice',
      difficulty: difficulty || 'Mixed',
      answers: gradedAnswers,
      totalQuestions,
      correctCount,
      scorePercent,
      timeTakenSeconds: Math.max(0, Number(timeTakenSeconds) || 0),
    });

    // Award student points for quiz completion
    if (req.user.role === 'student') {
      const pointsEarned = correctCount * 5;
      if (pointsEarned > 0) {
        await StudentProfile.findOneAndUpdate(
          { user: req.user._id },
          { $inc: { points: pointsEarned } }
        );
      }
    }

    res.status(201).json({
      success: true,
      attempt: {
        _id: attempt._id,
        totalQuestions,
        correctCount,
        scorePercent,
        timeTakenSeconds: attempt.timeTakenSeconds,
        createdAt: attempt.createdAt,
      },
      reviewItems,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/practice/history
 */
exports.getPracticeHistory = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find({ user: req.user._id })
      .populate('category', 'name')
      .populate('quiz', 'title')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    res.status(200).json({ success: true, attempts });
  } catch (error) {
    next(error);
  }
};
