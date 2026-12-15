const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Module',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
    },
    order: {
      type: Number,
      required: true,
      default: 1,
    },
    explanation: {
      type: String,
      required: [true, 'Lesson explanation is required'],
    },
    examples: [
      {
        title: { type: String, trim: true },
        problem: { type: String },
        solution: { type: String },
        codeSnippet: { type: String },
      },
    ],
    formulas: [
      {
        name: { type: String, trim: true },
        formula: { type: String, trim: true },
        note: { type: String, trim: true },
      },
    ],
    importantPoints: [{ type: String, trim: true }],
    summary: {
      type: String,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    estimatedMinutes: {
      type: Number,
      default: 15,
    },
  },
  {
    timestamps: true,
  }
);

lessonSchema.index({ module: 1, order: 1 });

module.exports = mongoose.model('Lesson', lessonSchema);
