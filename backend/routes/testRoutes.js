const express = require('express');
const testController = require('../controllers/testController');
const { protect, authorize, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', optionalAuth, testController.getTests);
router.post('/:id/start', protect, authorize('student'), testController.startTest);
router.post('/submit', protect, authorize('student'), testController.submitTest);
router.get('/attempts', protect, authorize('student'), testController.getMyTestAttempts);
router.get('/attempts/:attemptId', protect, authorize('student'), testController.getTestAttemptDetails);

router.post('/', protect, authorize('admin'), testController.createTest);
router.put('/:id', protect, authorize('admin'), testController.updateTest);
router.delete('/:id', protect, authorize('admin'), testController.deleteTest);

module.exports = router;
