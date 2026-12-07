const mongoose = require('mongoose');

const testSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Test title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    type: {
      type: String,
      enum: [
        'Aptitude',
        'Technical',
        'Programming',
        'Logical Reasoning',
        'Full-Length Placement',
      ],
      required: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Mixed'],
      default: 'Mixed',
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 240,
      default: 30,
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 1,
    },
    passingPercentage: {
      type: Number,
      default: 40,
      min: 1,
      max: 100,
    },
    questions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ],
    isPremium: {
      type: Boolean,
      default: false,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Test', testSchema);
