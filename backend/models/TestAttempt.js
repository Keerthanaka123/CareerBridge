const mongoose = require('mongoose');

const testAttemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'auto_submitted'],
      default: 'in_progress',
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    submittedAt: {
      type: Date,
    },
    answers: [
      {
        question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
        selectedOptionIndex: { type: Number, default: -1 },
        markedForReview: { type: Boolean, default: false },
        isCorrect: { type: Boolean, default: false },
        marksAwarded: { type: Number, default: 0 },
      },
    ],
    totalScore: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    incorrectCount: { type: Number, default: 0 },
    unansweredCount: { type: Number, default: 0 },
    accuracyPercent: { type: Number, default: 0 },
    timeTakenSeconds: { type: Number, default: 0 },
    topicBreakdown: [
      {
        topic: String,
        correct: Number,
        total: Number,
        accuracyPercent: Number,
      },
    ],
    improvementSuggestions: [{ type: String }],
  },
  {
    timestamps: true,
  }
);

testAttemptSchema.index({ user: 1, test: 1, createdAt: -1 });

module.exports = mongoose.model('TestAttempt', testAttemptSchema);
