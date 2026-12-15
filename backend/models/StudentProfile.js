const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    college: {
      type: String,
      trim: true,
      default: '',
    },
    degree: {
      type: String,
      trim: true,
      default: 'B.E. / B.Tech',
    },
    branch: {
      type: String,
      trim: true,
      default: 'Information Science & Engineering',
    },
    graduationYear: {
      type: Number,
    },
    skills: [{ type: String, trim: true }],
    careerGoal: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    points: {
      type: Number,
      default: 0,
    },
    badges: [
      {
        name: { type: String, required: true },
        description: { type: String, default: '' },
        earnedAt: { type: Date, default: Date.now },
      },
    ],
    puzzleCompletions: [
      {
        puzzle: { type: mongoose.Schema.Types.ObjectId, ref: 'Puzzle', required: true },
        solvedAt: { type: Date, default: Date.now },
        pointsEarned: { type: Number, default: 0 },
        usedHint: { type: Boolean, default: false },
      },
    ],
    downloadedResources: [
      {
        resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource' },
        downloadedAt: { type: Date, default: Date.now },
      },
    ],
    premiumAccess: {
      hasPremiumPass: { type: Boolean, default: false },
      unlockedModules: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Module' }],
      unlockedTests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Test' }],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
