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
    college: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: 'B.E. / B.Tech' },
    branch: { type: String, trim: true, default: 'Information Science' },
    graduationYear: { type: Number },
    skills: [{ type: String, trim: true }],
    careerGoal: { type: String, trim: true, default: 'Software Engineer' },
    bio: { type: String, trim: true, maxlength: 600, default: '' },
    linkedInUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    puzzlePoints: { type: Number, default: 0 },
    solvedPuzzles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Puzzle' }],
    unlockedPremiumModules: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Module' }],
    unlockedPremiumTests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Test' }],
    downloadedResources: [
      {
        resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource' },
        downloadedAt: { type: Date, default: Date.now },
      },
    ],
    badges: [
      {
        name: { type: String, required: true },
        description: { type: String, default: '' },
        earnedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
