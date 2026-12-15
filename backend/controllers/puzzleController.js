const Puzzle = require('../models/Puzzle');
const StudentProfile = require('../models/StudentProfile');

/**
 * GET /api/puzzles
 * Lists published puzzles without exposing answers. Includes user's completion status.
 */
exports.getPuzzles = async (req, res, next) => {
  try {
    const { category, difficulty } = req.query;
    const filter = { isPublished: true };
    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;

    const puzzles = await Puzzle.find(filter)
      .select('-answer -acceptedAliases')
      .sort({ isDailyPuzzle: -1, createdAt: -1 })
      .lean();

    let solvedMap = {};
    if (req.user && req.user.role === 'student') {
      const sp = await StudentProfile.findOne({ user: req.user._id }).lean();
      (sp?.puzzleCompletions || []).forEach((pc) => {
        solvedMap[String(pc.puzzle)] = pc;
      });
    }

    const data = puzzles.map((p) => ({
      ...p,
      isSolved: Boolean(solvedMap[String(p._id)]),
      completionInfo: solvedMap[String(p._id)] || null,
    }));

    const dailyPuzzle = data.find((p) => p.isDailyPuzzle) || data[0] || null;

    res.status(200).json({ success: true, puzzles: data, dailyPuzzle });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/puzzles/:id/solve
 * Validates user's puzzle answer server-side and awards points on first solve.
 */
exports.solvePuzzle = async (req, res, next) => {
  try {
    const { answer, usedHint = false } = req.body;
    if (!answer || !String(answer).trim()) {
      return res.status(400).json({ success: false, message: 'Please enter an answer.' });
    }

    const puzzle = await Puzzle.findById(req.params.id).select('+answer +acceptedAliases');
    if (!puzzle || !puzzle.isPublished) {
      return res.status(404).json({ success: false, message: 'Puzzle not found.' });
    }

    const normalize = (val) => String(val).trim().toLowerCase().replace(/\s+/g, ' ');
    const userAns = normalize(answer);
    const validAnswers = [normalize(puzzle.answer), ...(puzzle.acceptedAliases || []).map(normalize)];

    const isCorrect = validAnswers.includes(userAns);
    if (!isCorrect) {
      return res.status(200).json({
        success: true,
        isCorrect: false,
        message: 'Not quite right! Try checking a hint or reviewing the pattern.',
      });
    }

    let pointsEarned = 0;
    let alreadySolved = false;

    if (req.user.role === 'student') {
      const sp = await StudentProfile.findOne({ user: req.user._id });
      alreadySolved = sp?.puzzleCompletions?.some(
        (pc) => String(pc.puzzle) === String(puzzle._id)
      );

      if (!alreadySolved && sp) {
        pointsEarned = usedHint ? Math.max(5, Math.floor(puzzle.points / 2)) : puzzle.points;
        sp.puzzleCompletions.push({
          puzzle: puzzle._id,
          solvedAt: new Date(),
          pointsEarned,
          usedHint: Boolean(usedHint),
        });
        sp.points += pointsEarned;
        await sp.save();

        puzzle.solveCount += 1;
        await puzzle.save();
      }
    }

    return res.status(200).json({
      success: true,
      isCorrect: true,
      alreadySolved,
      pointsEarned,
      explanation: puzzle.explanation,
      correctAnswer: puzzle.answer,
      message: alreadySolved
        ? 'Correct! You have already earned points for this puzzle.'
        : `Spot on! You earned ${pointsEarned} points.`,
    });
  } catch (error) {
    next(error);
  }
};
