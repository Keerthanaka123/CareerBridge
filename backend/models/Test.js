const mongoose = require('mongoose');

const testSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Test title is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: [
        'Aptitude Test',
        'Technical Test',
        'Programming Assessment',
        'Logical Reasoning Test',
        'Full-Length Placement Test',
      ],
      required: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    instructions: {
      type: [String],
      default: [
        'Read each question carefully before selecting your answer.',
        'You can mark questions for review and navigate freely before submitting.',
        'The test will auto-submit when the countdown timer reaches zero.',
      ],
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      default: 30,
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 1,
    },
    passingPercent: {
      type: Number,
      default: 50,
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
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    availableFrom: {
      type: Date,
    },
    availableUntil: {
      type: Date,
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

module.exports = mongoose.model('Test', testSchema);
