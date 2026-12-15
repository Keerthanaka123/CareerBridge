const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Mock Interview', 'Resume Review', 'Career Guidance', 'Technical Mentoring', 'DSA Coaching'],
      default: 'Career Guidance',
    },
    description: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, required: true, min: 15, max: 180, default: 45 },
    price: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const slotSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    isBooked: { type: Boolean, default: false },
  },
  { _id: true }
);

const mentorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    professionalTitle: {
      type: String,
      trim: true,
      default: 'Industry Mentor',
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    qualifications: {
      type: String,
      trim: true,
      default: '',
    },
    experienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 1,
    },
    expertise: [{ type: String, trim: true }],
    bio: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: '',
    },
    profilePicture: {
      type: String,
      default: '',
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: '',
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    services: [serviceSchema],
    availableSlots: [slotSchema],
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
    },
    completedSessionsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

mentorProfileSchema.index({ approvalStatus: 1, expertise: 1, ratingAverage: -1 });

module.exports = mongoose.model('MentorProfile', mentorProfileSchema);
