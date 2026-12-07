const Question = require('../models/Question');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const StudentProfile = require('../models/StudentProfile');

exports.getQuestions = async (req, res, next) => {
  try {
    const { category, difficulty, topic } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;
    if (topic) filter.topic = { $regex: topic, $options: 'i' };

    const questions = await Question.find(filter)
      .populate('category', 'name')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, questions });
  } catch (error) {
    return next(error);
  }
};

exports.createQuestion = async (req, res, next) => {
  try {
    const { category, module, topic, questionText, options, correctOptionIndex, explanation, difficulty, marks } =
      req.body;

    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ success: false, message: 'Provide at least 2 options.' });
    }
    if (correctOptionIndex < 0 || correctOptionIndex >= options.length) {
      return res.status(400).json({ success: false, message: 'Correct option index is out of range.' });
    }

    const question = await Question.create({
      category,
      module: module || undefined,
      topic,
      questionText,
      options,
      correctOptionIndex,
      explanation,
      difficulty: difficulty || 'Medium',
      marks: marks || 1,
      createdBy: req.user._id,
    });

    return res.status(201).json({ success: true, question });
  } catch (error) {
    return next(error);
  }
};

exports.updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!question) return res.status(404).json({ success: false, message: 'Question not found.' });
    return res.status(200).json({ success: true, question });
  } catch (error) {
    return next(error);
  }
};

exports.deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ success: false, message: 'Question not found.' });
    return res.status(200).json({ success: true, message: 'Question deleted.' });
  } catch (error) {
    return next(error);
  }
};

exports.getQuizzes = async (req, res, next) => {
  try {
    const { category, difficulty } = req.query;
    const filter = {};
    if (req.user?.role !== 'admin') filter.isPublished = true;
    if (category) filter.category = category;
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;

    const quizzes = await Quiz.find(filter)
      .populate('category', 'name slug')
      .select('-questions')
      .sort({ createdAt: -1 });

    // Attach question counts cleanly
    const fullQuizzes = await Quiz.find(filter).select('_id questions');
    const countMap = Object.fromEntries(fullQuizzes.map((q) => [q._id.toString(), q.questions.length]));

    const result = quizzes.map((q) => ({
      ...q.toObject(),
      questionCount: countMap[q._id.toString()] || 0,
    }));

    return res.status(200).json({ success: true, quizzes: result });
  } catch (error) {
    return next(error);
  }
};

exports.createQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.create({
      ...req.body,
      createdBy: req.user._id,
    });
    return res.status(201).json({ success: true, quiz });
  } catch (error) {
    return next(error);
  }
};

exports.deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findByIdAndDelete(req.params.id);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });
    return res.status(200).json({ success: true, message: 'Quiz deleted.' });
  } catch (error) {
    return next(error);
  }
};

/**
 * Start a quiz or topic/random MCQ practice session.
 * SECURITY: Strips correctOptionIndex and explanation before sending to client.
 */
exports.startPracticeSession = async (req, res, next) => {
  try {
    const { quizId, categoryId, topic, difficulty, limit = 10, mode = 'topic_practice' } = req.query;

    let questions = [];
    let sessionTitle = 'Practice Quiz';
    let sessionTopic = topic || 'Mixed Topics';

    if (quizId) {
      const quiz = await Quiz.findById(quizId).populate({
        path: 'questions',
        select: '-correctOptionIndex -explanation',
      });
      if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });
      questions = quiz.questions;
      sessionTitle = quiz.title;
      sessionTopic = quiz.topic;
    } else {
      const filter = {};
      if (categoryId) filter.category = categoryId;
      if (topic && topic !== 'All') filter.topic = topic;
      if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;

      const countLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 30);
      const matched = await Question.find(filter).select('-correctOptionIndex -explanation');
      // Shuffle for random practice
      questions = matched.sort(() => Math.random() - 0.5).slice(0, countLimit);
      sessionTitle = mode === 'random_practice' ? 'Random Challenge Quiz' : `${sessionTopic} Practice`;
    }

    return res.status(200).json({
      success: true,
      session: {
        quizId: quizId || null,
        mode: quizId ? 'quiz' : mode,
        title: sessionTitle,
        topic: sessionTopic,
        questions,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.submitPracticeSession = async (req, res, next) => {
  try {
    const { quizId, mode = 'topic_practice', topic = 'General', answers = [], timeTakenSeconds = 0 } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'No answers were submitted.' });
    }

    const questionIds = answers.map((a) => a.questionId);
    const dbQuestions = await Question.find({ _id: { $in: questionIds } });
    const qMap = Object.fromEntries(dbQuestions.map((q) => [q._id.toString(), q]));

    let correctCount = 0;
    const evaluatedAnswers = [];
    const detailedReview = [];

    for (const item of answers) {
      const q = qMap[item.questionId];
      if (!q) continue;
      const selectedIdx = Number(item.selectedOptionIndex);
      const isCorrect = selectedIdx === q.correctOptionIndex;
      if (isCorrect) correctCount += 1;

      evaluatedAnswers.push({
        question: q._id,
        selectedOptionIndex: selectedIdx,
        isCorrect,
      });

      detailedReview.push({
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        selectedOptionIndex: selectedIdx,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        explanation: q.explanation,
        topic: q.topic,
      });
    }

    const totalQuestions = evaluatedAnswers.length;
    const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const attempt = await QuizAttempt.create({
      student: req.user._id,
      quiz: quizId || undefined,
      mode,
      topic,
      answers: evaluatedAnswers,
      totalQuestions,
      correctCount,
      scorePercentage,
      timeTakenSeconds,
    });

    // Award Quiz Explorer badge if score >= 70%
    if (scorePercentage >= 70) {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      if (profile && !profile.badges.some((b) => b.name === 'Quiz Sharp Shooter')) {
        profile.badges.push({
          name: 'Quiz Sharp Shooter',
          description: 'Scored 70% or above in a Practice Zone quiz!',
        });
        await profile.save();
      }
    }

    return res.status(201).json({
      success: true,
      attempt,
      review: detailedReview,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMyQuizAttempts = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find({ student: req.user._id })
      .populate('quiz', 'title topic')
      .sort({ createdAt: -1 })
      .limit(30);
    return res.status(200).json({ success: true, attempts });
  } catch (error) {
    return next(error);
  }
};

exports.getTopicsList = async (req, res, next) => {
  try {
    const filter = req.query.categoryId ? { category: req.query.categoryId } : {};
    const topics = await Question.distinct('topic', filter);
    return res.status(200).json({ success: true, topics });
  } catch (error) {
    return next(error);
  }
};
