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
      required: [true, 'Detailed explanation is required'],
    },
    examples: [
      {
        title: { type: String, trim: true },
        content: { type: String },
        code: { type: String },
      },
    ],
    formulas: [{ type: String, trim: true }],
    importantPoints: [{ type: String, trim: true }],
    summary: {
      type: String,
      default: '',
    },
    practiceQuestions: [
      {
        prompt: { type: String, required: true },
        answer: { type: String, required: true },
        explanation: { type: String, default: '' },
      },
    ],
    images: [{ type: String }],
  },
  { timestamps: true }
);

lessonSchema.index({ module: 1, order: 1 });

module.exports = mongoose.model('Lesson', lessonSchema);
