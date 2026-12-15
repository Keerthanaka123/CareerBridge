const express = require('express');
const router = express.Router();
const practiceController = require('../controllers/practiceController');
const { protect } = require('../middleware/authMiddleware');

router.get('/topics', practiceController.getPracticeTopics);
router.post('/start', protect, practiceController.startPracticeQuiz);
router.post('/check-question', protect, practiceController.checkSingleQuestion);
router.post('/submit', protect, practiceController.submitPracticeQuiz);
router.get('/history', protect, practiceController.getPracticeHistory);

module.exports = router;
