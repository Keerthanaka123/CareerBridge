const crypto = require('crypto');
const Payment = require('../models/Payment');
const Donation = require('../models/Donation');
const Booking = require('../models/Booking');
const Module = require('../models/Module');
const Test = require('../models/Test');
const StudentProfile = require('../models/StudentProfile');
const config = require('../config/env');
const razorpayService = require('../services/razorpayService');
const { sendEmail, sendSMS, createInAppNotification } = require('../services/notificationService');

// When MOCK_PAYMENTS=true in .env, payments are simulated (no Razorpay account needed).
const MOCK_PAYMENTS = process.env.MOCK_PAYMENTS === 'true';

const generateReceiptNumber = (prefix = 'CB') =>
  `${prefix}-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

exports.getPaymentConfig = async (_req, res) => {
  res.status(200).json({
    success: true,
    razorpayConfigured: MOCK_PAYMENTS || config.razorpay.isConfigured,
    keyId: MOCK_PAYMENTS ? 'rzp_test_mock' : config.razorpay.isConfigured ? config.razorpay.keyId : null,
    mock: MOCK_PAYMENTS,
    mode: 'test',
  });
};

exports.createPaymentOrder = async (req, res, next) => {
  try {
    const {
      purpose,
      referenceId,
      customAmount,
      donorName,
      donorEmail,
      donorPhone,
      donationMessage,
      idempotencyKey,
    } = req.body;

    // Idempotency guard: avoid creating duplicate orders on retries
    if (idempotencyKey) {
      const existingPayment = await Payment.findOne({ idempotencyKey });
      if (existingPayment) {
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          payment: existingPayment,
          razorpayConfigured: MOCK_PAYMENTS || config.razorpay.isConfigured,
          keyId: MOCK_PAYMENTS ? 'rzp_test_mock' : config.razorpay.isConfigured ? config.razorpay.keyId : null,
          mock: MOCK_PAYMENTS,
        });
      }
    }

    let baseAmount = 0;
    let description = '';
    let referenceModel = 'None';
    let booking = null;
    let donation = null;

    if (purpose === 'premium_module') {
      const mod = await Module.findById(referenceId);
      if (!mod || !mod.isPremium || mod.price <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid premium module selected.' });
      }
      baseAmount = mod.price;
      description = `Premium Learning Module: ${mod.title}`;
      referenceModel = 'Module';
    } else if (purpose === 'premium_test') {
      const test = await Test.findById(referenceId);
      if (!test || !test.isPremium || test.price <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid premium mock test selected.' });
      }
      baseAmount = test.price;
      description = `Premium Mock Test: ${test.title}`;
      referenceModel = 'Test';
    } else if (
      ['mentor_service', 'resume_review', 'mock_interview', 'career_guidance'].includes(purpose)
    ) {
      booking = await Booking.findById(referenceId);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }
      if (req.user && booking.student.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to pay for this booking.' });
      }
      if (booking.paymentStatus === 'paid') {
        return res.status(400).json({ success: false, message: 'This booking is already paid.' });
      }
      baseAmount = booking.price;
      description = `Mentor Session: ${booking.serviceTitle} (${booking.date} ${booking.timeSlot})`;
      referenceModel = 'Booking';
    } else if (purpose === 'donation') {
      const amt = Number(customAmount);
      if (!amt || amt < 10 || amt > 500000) {
        return res.status(400).json({
          success: false,
          message: 'Donation amount must be between ₹10 and ₹5,00,000.',
        });
      }
      baseAmount = amt;
      description = 'Donation to Sponsor Student Career & Learning Sessions';
      referenceModel = 'Donation';
    } else {
      return res.status(400).json({ success: false, message: 'Unsupported payment purpose.' });
    }

    const receiptNumber = generateReceiptNumber(purpose === 'donation' ? 'DON' : 'PAY');
    const platformFee = 0; // Transparent zero platform markup
    const totalAmount = baseAmount + platformFee;

    const rzpResult = MOCK_PAYMENTS
      ? {
          configured: true,
          keyId: 'rzp_test_mock',
          mock: true,
          order: {
            id: `order_mock_${crypto.randomBytes(6).toString('hex')}`,
            amount: Math.round(totalAmount * 100),
            currency: 'INR',
          },
        }
      : await razorpayService.createOrder({
          amountInInr: totalAmount,
          receipt: receiptNumber,
          notes: { purpose, referenceId: String(referenceId || '') },
        });

    if (!rzpResult.configured) {
      return res.status(503).json({
        success: false,
        razorpayConfigured: false,
        message: rzpResult.message,
      });
    }

    if (purpose === 'donation') {
      donation = await Donation.create({
        donor: req.user?._id || undefined,
        donorName: donorName || req.user?.fullName || 'Supporter',
        donorEmail: donorEmail || req.user?.email || '',
        donorPhone: donorPhone || req.user?.phone || '',
        message: donationMessage || '',
        amount: totalAmount,
        status: 'pending',
        receiptNumber,
      });
    }

    const payment = await Payment.create({
      user: req.user?._id || undefined,
      customerName: donorName || req.user?.fullName || '',
      customerEmail: donorEmail || req.user?.email || '',
      customerPhone: donorPhone || req.user?.phone || '',
      purpose,
      referenceId: donation ? donation._id : referenceId || undefined,
      referenceModel,
      description,
      baseAmount,
      platformFee,
      totalAmount,
      razorpayOrderId: rzpResult.order.id,
      idempotencyKey: idempotencyKey || undefined,
      status: 'created',
      receiptNumber,
    });

    if (donation) {
      donation.payment = payment._id;
      await donation.save();
    }
    if (booking) {
      booking.payment = payment._id;
      await booking.save();
    }

    return res.status(201).json({
      success: true,
      razorpayConfigured: true,
      keyId: rzpResult.keyId,
      mock: Boolean(rzpResult.mock),
      order: rzpResult.order,
      payment,
      donation,
    });
  } catch (error) {
    return next(error);
  }
};

exports.createQrPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.body;
    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment order not found.' });
    }

    if (MOCK_PAYMENTS) {
      return res.status(200).json({
        success: true,
        qrSupported: false,
        message: 'UPI QR is not available in mock payment mode.',
      });
    }

    const qrResult = await razorpayService.createUpiQrCode({
      amountInInr: payment.totalAmount,
      name: 'CareerBridge',
      description: payment.description,
      notes: { paymentId: payment._id.toString(), receiptNumber: payment.receiptNumber },
    });

    if (!qrResult.supported) {
      return res.status(200).json({
        success: true,
        qrSupported: false,
        message: qrResult.reason,
      });
    }

    return res.status(200).json({
      success: true,
      qrSupported: true,
      qr: qrResult.qr,
      payment,
    });
  } catch (error) {
    return next(error);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Incomplete Razorpay payment verification payload.',
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id }).populate('user');
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment order record not found.' });
    }

    // Idempotent check if already verified
    if (payment.status === 'paid') {
      return res.status(200).json({
        success: true,
        alreadyProcessed: true,
        message: 'Payment already verified.',
        payment,
      });
    }

    const isSignatureValid =
      (MOCK_PAYMENTS && String(razorpay_order_id).startsWith('order_mock_')) ||
      razorpayService.verifyPaymentSignature({
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
      });

    if (!isSignatureValid) {
      payment.status = 'failed';
      payment.failureReason = 'Invalid Razorpay signature verification.';
      await payment.save();

      if (payment.customerEmail) {
        await sendEmail({
          userId: payment.user?._id,
          to: payment.customerEmail,
          subject: 'CareerBridge — Payment Verification Failed',
          text: `Payment verification failed for ${payment.description} (Ref: ${payment.receiptNumber}).`,
          category: 'payment',
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed. Access was not granted.',
      });
    }

    // Mark payment paid
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = 'paid';
    payment.paidAt = new Date();
    await payment.save();

    // Fulfill order based on purpose
    if (payment.referenceModel === 'Module' && payment.user) {
      await StudentProfile.findOneAndUpdate(
        { user: payment.user._id },
        { $addToSet: { unlockedPremiumModules: payment.referenceId } },
        { upsert: true }
      );
    } else if (payment.referenceModel === 'Test' && payment.user) {
      await StudentProfile.findOneAndUpdate(
        { user: payment.user._id },
        { $addToSet: { unlockedPremiumTests: payment.referenceId } },
        { upsert: true }
      );
    } else if (payment.referenceModel === 'Booking') {
      const booking = await Booking.findById(payment.referenceId).populate('mentor');
      if (booking) {
        booking.paymentStatus = 'paid';
        booking.status = 'pending'; // Now ready for mentor confirmation
        await booking.save();

        if (booking.mentor) {
          await createInAppNotification({
            userId: booking.mentor._id,
            category: 'booking',
            title: 'Paid Booking Request Received',
            message: `A paid booking for "${booking.serviceTitle}" on ${booking.date} (${booking.timeSlot}) awaits your confirmation.`,
          });
        }
      }
    } else if (payment.referenceModel === 'Donation') {
      await Donation.findByIdAndUpdate(payment.referenceId, { status: 'completed' });
    }

    const recipientEmail = payment.customerEmail || payment.user?.email;
    const recipientPhone = payment.customerPhone || payment.user?.phone;

    if (payment.user) {
      await createInAppNotification({
        userId: payment.user._id,
        category: payment.purpose === 'donation' ? 'donation' : 'payment',
        title: payment.purpose === 'donation' ? 'Donation Receipt Confirmed' : 'Payment Confirmed',
        message: `₹${payment.totalAmount} confirmed for ${payment.description}. Receipt: ${payment.receiptNumber}`,
      });
    }

    if (recipientEmail) {
      await sendEmail({
        userId: payment.user?._id,
        to: recipientEmail,
        subject:
          payment.purpose === 'donation'
            ? `CareerBridge Donation Receipt — ${payment.receiptNumber}`
            : `CareerBridge Payment Confirmation — ${payment.receiptNumber}`,
        text: `Thank you! Your payment of ₹${payment.totalAmount} for "${payment.description}" is confirmed. Receipt: ${payment.receiptNumber}, Razorpay Payment ID: ${razorpay_payment_id}.`,
        category: payment.purpose === 'donation' ? 'donation' : 'payment',
        userPreferences: payment.user?.notificationPreferences,
      });
    }

    if (recipientPhone) {
      await sendSMS({
        userId: payment.user?._id,
        to: recipientPhone,
        message: `CareerBridge: Payment of Rs.${payment.totalAmount} confirmed (${payment.receiptNumber}).`,
        category: 'payment',
        userPreferences: payment.user?.notificationPreferences,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified and processed successfully!',
      payment,
    });
  } catch (error) {
    return next(error);
  }
};

exports.markPaymentCancelledOrFailed = async (req, res, next) => {
  try {
    const { paymentId, status = 'cancelled', reason = '' } = req.body;
    const payment = await Payment.findById(paymentId);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found.' });
    if (payment.status === 'paid') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a completed payment.' });
    }

    payment.status = status === 'failed' ? 'failed' : 'cancelled';
    payment.failureReason = reason || 'Cancelled by user during checkout.';
    await payment.save();

    if (payment.referenceModel === 'Booking') {
      await Booking.findByIdAndUpdate(payment.referenceId, {
        paymentStatus: 'failed',
        status: 'cancelled',
        cancellationReason: payment.failureReason,
      });
    } else if (payment.referenceModel === 'Donation') {
      await Donation.findByIdAndUpdate(payment.referenceId, { status: 'failed' });
    }

    return res.status(200).json({
      success: true,
      message: `Payment marked as ${payment.status}.`,
      payment,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
    const donations = await Donation.find({ donor: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, payments, donations });
  } catch (error) {
    return next(error);
  }
};

exports.getPublicDonationsSummary = async (_req, res, next) => {
  try {
    const completed = await Donation.find({ status: 'completed' })
      .select('donorName amount purpose message receiptNumber createdAt')
      .sort({ createdAt: -1 })
      .limit(12);

    const agg = await Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, totalRaised: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    return res.status(200).json({
      success: true,
      totalRaised: agg[0]?.totalRaised || 0,
      totalDonations: agg[0]?.count || 0,
      recentDonations: completed,
    });
  } catch (error) {
    return next(error);
  }
};