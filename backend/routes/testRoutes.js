const express = require('express');
const router = express.Router();
const testController = require('../controllers/testController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, testController.getTests);
router.post('/:id/start', protect, testController.startTest);
router.post('/attempts/:attemptId/submit', protect, testController.submitTestAttempt);
router.get('/attempts/:attemptId', protect, testController.getTestAttemptResult);

module.exports = router;
