const express = require('express');
const router = express.Router();
const puzzleController = require('../controllers/puzzleController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, puzzleController.getPuzzles);
router.post('/:id/solve', protect, puzzleController.solvePuzzle);

module.exports = router;
