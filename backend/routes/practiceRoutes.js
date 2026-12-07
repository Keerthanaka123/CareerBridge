const express = require('express');
const practiceController = require('../controllers/practiceController');
const { protect, authorize, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// Question Bank (Admin)
router.get('/questions', protect, authorize('admin'), practiceController.getQuestions);
router.post('/questions', protect, authorize('admin'), practiceController.createQuestion);
router.put('/questions/:id', protect, authorize('admin'), practiceController.updateQuestion);
router.delete('/questions/:id', protect, authorize('admin'), practiceController.deleteQuestion);

// Topics & Quizzes
router.get('/topics', practiceController.getTopicsList);
router.get('/quizzes', optionalAuth, practiceController.getQuizzes);
router.post('/quizzes', protect, authorize('admin'), practiceController.createQuiz);
router.delete('/quizzes/:id', protect, authorize('admin'), practiceController.deleteQuiz);

// Practice Sessions (Authenticated students & admins)
router.get('/session/start', protect, practiceController.startPracticeSession);
router.post('/session/submit', protect, authorize('student'), practiceController.submitPracticeSession);
router.get('/attempts', protect, authorize('student'), practiceController.getMyQuizAttempts);

module.exports = router;
