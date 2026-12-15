const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('admin'));

router.get('/overview', adminController.getAdminOverview);

// Users
router.get('/users', adminController.getUsers);
router.put('/users/:id/toggle-active', adminController.toggleUserActive);
router.post('/users/create-admin', adminController.createAdminAccount);

// Mentors
router.get('/mentors', adminController.getAllMentors);
router.put('/mentors/:mentorProfileId/approval', adminController.updateMentorApproval);

// Learning Academy
router.post('/categories', adminController.createCategory);
router.get('/modules', adminController.getAllModulesAdmin);
router.post('/modules', adminController.createModule);
router.put('/modules/:id', adminController.updateModule);
router.post('/modules/:moduleId/lessons', adminController.addLessonToModule);
router.delete('/resources/:id', adminController.deleteResource);

// Question Bank & Quizzes
router.get('/questions', adminController.getQuestions);
router.post('/questions', adminController.createQuestion);
router.put('/questions/:id', adminController.updateQuestion);
router.delete('/questions/:id', adminController.deleteQuestion);
router.get('/quizzes', adminController.getQuizzesAdmin);
router.post('/quizzes', adminController.createQuiz);

// Mock Tests & Puzzles
router.get('/tests', adminController.getTestsAdmin);
router.post('/tests', adminController.createTest);
router.put('/tests/:id', adminController.updateTest);
router.get('/puzzles', adminController.getPuzzlesAdmin);
router.post('/puzzles', adminController.createPuzzle);
router.delete('/puzzles/:id', adminController.deletePuzzle);

// Operations
router.get('/bookings', adminController.getAllBookings);
router.get('/payments', adminController.getAllPayments);
router.get('/reviews', adminController.getAllReviews);
router.put('/reviews/:id/moderate', adminController.moderateReview);

// Notifications
router.post('/notifications/announce', adminController.sendAnnouncement);
router.get('/notifications/logs', adminController.getNotificationLogs);

module.exports = router;
