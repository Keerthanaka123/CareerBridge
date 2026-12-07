const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    customerName: { type: String, trim: true, default: '' },
    customerEmail: { type: String, trim: true, default: '' },
    customerPhone: { type: String, trim: true, default: '' },
    purpose: {
      type: String,
      enum: [
        'premium_module',
        'premium_test',
        'mentor_service',
        'resume_review',
        'mock_interview',
        'career_guidance',
        'donation',
      ],
      required: true,
      index: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    referenceModel: {
      type: String,
      enum: ['Module', 'Test', 'Booking', 'Donation', 'None'],
      default: 'None',
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    baseAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    platformFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    provider: {
      type: String,
      enum: ['razorpay'],
      default: 'razorpay',
    },
    razorpayOrderId: {
      type: String,
      unique: true,
      sparse: true,
    },
    razorpayPaymentId: {
      type: String,
      sparse: true,
    },
    razorpaySignature: {
      type: String,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    status: {
      type: String,
      enum: ['created', 'paid', 'failed', 'cancelled', 'expired'],
      default: 'created',
      index: true,
    },
    failureReason: {
      type: String,
      default: '',
    },
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
    },
    paidAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
