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
        'Number Puzzles',
        'Logical Reasoning',
        'Pattern Recognition',
        'Coding Puzzles',
        'Brain Teasers',
      ],
      required: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
      index: true,
    },
    prompt: {
      type: String,
      required: [true, 'Puzzle prompt is required'],
    },
    hints: [{ type: String, trim: true }],
    answer: {
      type: String,
      required: [true, 'Puzzle answer is required'],
      trim: true,
    },
    acceptableAnswers: [{ type: String, trim: true }],
    explanation: {
      type: String,
      required: [true, 'Explanation is required'],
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
    dailyDate: {
      type: String, // YYYY-MM-DD
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Puzzle', puzzleSchema);
