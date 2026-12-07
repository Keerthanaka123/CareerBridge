const express = require('express');
const puzzleController = require('../controllers/puzzleController');
const { protect, authorize, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', optionalAuth, puzzleController.getPuzzles);
router.get('/daily', optionalAuth, puzzleController.getDailyPuzzle);
router.post('/:id/submit', protect, authorize('student'), puzzleController.submitPuzzleAnswer);

router.post('/', protect, authorize('admin'), puzzleController.createPuzzle);
router.put('/:id', protect, authorize('admin'), puzzleController.updatePuzzle);
router.delete('/:id', protect, authorize('admin'), puzzleController.deletePuzzle);

module.exports = router;
