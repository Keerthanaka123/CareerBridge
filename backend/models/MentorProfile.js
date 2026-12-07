const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Mock Interview', 'Resume Review', 'Career Guidance', '1-on-1 Mentoring', 'Technical Prep'],
    default: '1-on-1 Mentoring',
  },
  description: { type: String, trim: true, default: '' },
  durationMinutes: { type: Number, required: true, min: 15, max: 180, default: 45 },
  price: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true },
});

const availabilitySlotSchema = new mongoose.Schema({
  dayOfWeek: {
    type: String,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    required: true,
  },
  startTime: { type: String, required: true }, // e.g. "10:00"
  endTime: { type: String, required: true },   // e.g. "11:00"
  isAvailable: { type: Boolean, default: true },
});

const mentorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, trim: true, default: 'Industry Mentor' },
    company: { type: String, trim: true, default: '' },
    qualifications: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, min: 0, max: 60, default: 1 },
    expertise: [{ type: String, trim: true }],
    bio: { type: String, trim: true, maxlength: 1200, default: '' },
    linkedInUrl: { type: String, trim: true, default: '' },
    services: [serviceSchema],
    availabilitySlots: [availabilitySlotSchema],
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    approvalRemarks: { type: String, trim: true, default: '' },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    totalSessionsCompleted: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
  },
  { timestamps: true }
);

mentorProfileSchema.index({ approvalStatus: 1, averageRating: -1 });
mentorProfileSchema.index({ expertise: 1 });

module.exports = mongoose.model('MentorProfile', mentorProfileSchema);
