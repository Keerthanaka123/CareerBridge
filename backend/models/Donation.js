const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    donorName: {
      type: String,
      required: [true, 'Donor name is required'],
      trim: true,
    },
    donorEmail: {
      type: String,
      required: [true, 'Donor email is required'],
      trim: true,
      lowercase: true,
    },
    donorPhone: {
      type: String,
      trim: true,
      default: '',
    },
    purpose: {
      type: String,
      default: 'Sponsor Student Career & Learning Sessions',
      trim: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
      min: [10, 'Minimum donation amount is ₹10'],
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    receiptNumber: {
      type: String,
      unique: true,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Donation', donationSchema);
