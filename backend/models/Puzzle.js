const mongoose = require('mongoose');

const puzzleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Puzzle title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Number puzzles',
        'Logical reasoning',
        'Pattern recognition',
        'Coding puzzles',
        'Brain teasers',
      ],
      required: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Easy',
      index: true,
    },
    prompt: {
      type: String,
      required: [true, 'Puzzle prompt is required'],
    },
    hints: [{ type: String, trim: true }],
    answer: {
      type: String,
      required: true,
      select: false,
    },
    acceptedAliases: {
      type: [String],
      default: [],
      select: false,
    },
    explanation: {
      type: String,
      required: true,
    },
    points: {
      type: Number,
      default: 20,
      min: 5,
    },
    isDailyPuzzle: {
      type: Boolean,
      default: false,
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    solveCount: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Puzzle', puzzleSchema);
