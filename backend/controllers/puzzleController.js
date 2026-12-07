const Puzzle = require('../models/Puzzle');
const StudentProfile = require('../models/StudentProfile');

exports.getPuzzles = async (req, res, next) => {
  try {
    const { category, difficulty } = req.query;
    const filter = {};
    if (req.user?.role !== 'admin') filter.isPublished = true;
    if (category && category !== 'All') filter.category = category;
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;

    const query = Puzzle.find(filter).sort({ isDailyPuzzle: -1, createdAt: -1 });
    if (req.user?.role !== 'admin') {
      query.select('-answer -acceptableAnswers -explanation');
    }
    const puzzles = await query;

    let solvedIds = new Set();
    let puzzlePoints = 0;
    if (req.user?.role === 'student') {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      if (profile) {
        solvedIds = new Set(profile.solvedPuzzles.map((id) => id.toString()));
        puzzlePoints = profile.puzzlePoints || 0;
      }
    }

    const enriched = puzzles.map((p) => ({
      ...p.toObject(),
      isSolved: solvedIds.has(p._id.toString()),
    }));

    return res.status(200).json({
      success: true,
      puzzles: enriched,
      puzzlePoints,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getDailyPuzzle = async (req, res, next) => {
  try {
    let puzzle = await Puzzle.findOne({ isDailyPuzzle: true, isPublished: true }).select(
      '-answer -acceptableAnswers -explanation'
    );
    if (!puzzle) {
      puzzle = await Puzzle.findOne({ isPublished: true })
        .sort({ createdAt: -1 })
        .select('-answer -acceptableAnswers -explanation');
    }

    let isSolved = false;
    if (puzzle && req.user?.role === 'student') {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      isSolved = Boolean(
        profile?.solvedPuzzles.some((id) => id.toString() === puzzle._id.toString())
      );
    }

    return res.status(200).json({
      success: true,
      puzzle: puzzle ? { ...puzzle.toObject(), isSolved } : null,
    });
  } catch (error) {
    return next(error);
  }
};

exports.submitPuzzleAnswer = async (req, res, next) => {
  try {
    const { answer } = req.body;
    const puzzle = await Puzzle.findById(req.params.id);
    if (!puzzle) return res.status(404).json({ success: false, message: 'Puzzle not found.' });

    const normalize = (val) => String(val || '').trim().toLowerCase();
    const userAns = normalize(answer);
    const validAnswers = [puzzle.answer, ...(puzzle.acceptableAnswers || [])].map(normalize);

    const isCorrect = validAnswers.includes(userAns);
    if (!isCorrect) {
      return res.status(200).json({
        success: true,
        isCorrect: false,
        message: 'Not quite right! Try using a hint or rethink the pattern.',
      });
    }

    let pointsAwarded = 0;
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (profile) {
      const alreadySolved = profile.solvedPuzzles.some(
        (id) => id.toString() === puzzle._id.toString()
      );
      if (!alreadySolved) {
        profile.solvedPuzzles.push(puzzle._id);
        profile.puzzlePoints += puzzle.points;
        pointsAwarded = puzzle.points;

        if (
          profile.solvedPuzzles.length >= 3 &&
          !profile.badges.some((b) => b.name === 'Puzzle Mastermind')
        ) {
          profile.badges.push({
            name: 'Puzzle Mastermind',
            description: 'Solved 3 or more logic & coding puzzles!',
          });
        }
        await profile.save();
      }
    }

    return res.status(200).json({
      success: true,
      isCorrect: true,
      pointsAwarded,
      totalPuzzlePoints: profile?.puzzlePoints || 0,
      explanation: puzzle.explanation,
      message:
        pointsAwarded > 0
          ? `Correct! You earned +${pointsAwarded} points.`
          : 'Correct! (You had already solved this puzzle earlier.)',
    });
  } catch (error) {
    return next(error);
  }
};

exports.createPuzzle = async (req, res, next) => {
  try {
    if (req.body.isDailyPuzzle) {
      await Puzzle.updateMany({}, { isDailyPuzzle: false });
    }
    const puzzle = await Puzzle.create({
      ...req.body,
      createdBy: req.user._id,
    });
    return res.status(201).json({ success: true, puzzle });
  } catch (error) {
    return next(error);
  }
};

exports.updatePuzzle = async (req, res, next) => {
  try {
    if (req.body.isDailyPuzzle) {
      await Puzzle.updateMany({ _id: { $ne: req.params.id } }, { isDailyPuzzle: false });
    }
    const puzzle = await Puzzle.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!puzzle) return res.status(404).json({ success: false, message: 'Puzzle not found.' });
    return res.status(200).json({ success: true, puzzle });
  } catch (error) {
    return next(error);
  }
};

exports.deletePuzzle = async (req, res, next) => {
  try {
    const puzzle = await Puzzle.findByIdAndDelete(req.params.id);
    if (!puzzle) return res.status(404).json({ success: false, message: 'Puzzle not found.' });
    return res.status(200).json({ success: true, message: 'Puzzle deleted.' });
  } catch (error) {
    return next(error);
  }
};
