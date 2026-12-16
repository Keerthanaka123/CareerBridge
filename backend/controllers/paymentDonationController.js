const crypto = require('crypto');
const Payment = require('../models/Payment');
const Donation = require('../models/Donation');
const Booking = require('../models/Booking');
const Module = require('../models/Module');
const Test = require('../models/Test');
const StudentProfile = require('../models/StudentProfile');
const MentorProfile = require('../models/MentorProfile');
const {
  isRazorpayConfigured,
  createRazorpayOrder,
  createRazorpayQrCode,
  fetchRazorpayQrStatus,
  verifyRazorpaySignature,
} = require('../services/paymentService');
const { dispatchNotification: rawDispatchNotification } = require('../services/notificationService');

// When MOCK_PAYMENTS=true in .env, payments are simulated (no Razorpay account needed).
const MOCK_PAYMENTS = process.env.MOCK_PAYMENTS === 'true';

// Notifications must never break a payment (email/SMS settings may be placeholders).
async function dispatchNotification(payload) {
  try {
    await rawDispatchNotification(payload);
  } catch (err) {
    console.error('Notification failed (ignored):', err.message);
  }
}

function buildMockOrder(amountInInr) {
  return {
    configured: true,
    mock: true,
    keyId: 'rzp_test_mock',
    order: {
      id: `order_mock_${crypto.randomBytes(6).toString('hex')}`,
      amount: Math.round(Number(amountInInr) * 100),
      currency: 'INR',
    },
  };
}

function generateReceiptNumber(prefix = 'CB') {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * Apply entitlements only AFTER verified payment. Idempotent!
 */
async function fulfillVerifiedPayment(payment) {
  if (payment.paymentType === 'mentor_booking' && payment.referenceId) {
    const booking = await Booking.findById(payment.referenceId).populate('student mentor');
    if (booking && booking.paymentStatus !== 'paid') {
      booking.paymentStatus = 'paid';
      booking.status = 'pending'; // Now ready for mentor confirmation
      booking.payment = payment._id;
      await booking.save();

      await dispatchNotification({
        user: booking.student,
        eventType: 'booking_payment_confirmed',
        subject: `Booking Payment Confirmed — ${booking.serviceTitle}`,
        message: `Payment of INR ${payment.totalAmount} (Ref: ${payment.receiptNumber}) is confirmed for "${booking.serviceTitle}" on ${booking.date} at ${booking.startTime}.`,
        sendEmailChannel: true,
        sendSmsChannel: true,
      });
    }
  } else if (payment.paymentType === 'premium_module' && payment.referenceId && payment.user) {
    await StudentProfile.findOneAndUpdate(
      { user: payment.user },
      { $addToSet: { 'premiumAccess.unlockedModules': payment.referenceId } },
      { upsert: true }
    );
  } else if (payment.paymentType === 'premium_test' && payment.referenceId && payment.user) {
    await StudentProfile.findOneAndUpdate(
      { user: payment.user },
      { $addToSet: { 'premiumAccess.unlockedTests': payment.referenceId } },
      { upsert: true }
    );
  } else if (payment.paymentType === 'premium_pass' && payment.user) {
    await StudentProfile.findOneAndUpdate(
      { user: payment.user },
      { $set: { 'premiumAccess.hasPremiumPass': true } },
      { upsert: true }
    );
  } else if (payment.paymentType === 'donation' && payment.referenceId) {
    const donation = await Donation.findById(payment.referenceId);
    if (donation && donation.status !== 'completed') {
      donation.status = 'completed';
      donation.payment = payment._id;
      await donation.save();

      await dispatchNotification({
        email: donation.donorEmail,
        phone: donation.donorPhone,
        eventType: 'donation_receipt',
        subject: `CareerBridge Donation Receipt — ${donation.receiptReference}`,
        message: `Thank you ${donation.donorName} for sponsoring INR ${donation.amount} toward "${donation.purpose}". Receipt Reference: ${donation.receiptReference}. Note: CareerBridge contributions are educational sponsorships and do not imply tax-exempt charitable status.`,
        sendEmailChannel: true,
        sendSmsChannel: false,
      });
    }
  }
}

/**
 * GET /api/payments/config
 * Returns safe public Razorpay configuration status (never exposes secret).
 */
exports.getPaymentConfig = async (req, res) => {
  const configured = MOCK_PAYMENTS || isRazorpayConfigured();
  res.status(200).json({
    success: true,
    configured,
    mock: MOCK_PAYMENTS,
    keyId: MOCK_PAYMENTS ? 'rzp_test_mock' : isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID : null,
    mode: 'test',
  });
};

/**
 * POST /api/payments/create-order
 * Creates a server-side Razorpay Order (or a mock order) and Payment record.
 */
exports.createOrder = async (req, res, next) => {
  try {
    const { paymentType, referenceId, includeQr = false } = req.body;

    let amount = 0;
    let description = '';

    if (paymentType === 'mentor_booking') {
      const booking = await Booking.findById(referenceId);
      if (!booking || String(booking.student) !== String(req.user._id)) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }
      if (booking.paymentStatus === 'paid') {
        return res.status(400).json({ success: false, message: 'This booking is already paid.' });
      }
      amount = booking.price;
      description = `Mentor Session: ${booking.serviceTitle} (${booking.date})`;
    } else if (paymentType === 'premium_module') {
      const mod = await Module.findById(referenceId);
      if (!mod || !mod.isPremium) {
        return res.status(404).json({ success: false, message: 'Premium module not found.' });
      }
      amount = mod.price || 199;
      description = `Unlock Premium Module: ${mod.title}`;
    } else if (paymentType === 'premium_test') {
      const test = await Test.findById(referenceId);
      if (!test || !test.isPremium) {
        return res.status(404).json({ success: false, message: 'Premium test not found.' });
      }
      amount = test.price || 149;
      description = `Unlock Premium Test: ${test.title}`;
    } else if (paymentType === 'premium_pass') {
      amount = 499;
      description = 'CareerBridge All-Access Premium Pass';
    } else {
      return res.status(400).json({ success: false, message: 'Invalid payment type.' });
    }

    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'This item is free and requires no payment.' });
    }

    const receiptNumber = generateReceiptNumber('CB');
    const rzpResult = MOCK_PAYMENTS
      ? buildMockOrder(amount)
      : await createRazorpayOrder({
          amountInInr: amount,
          receiptNumber,
          notes: { paymentType, userId: String(req.user._id), referenceId: String(referenceId || '') },
        });

    if (!rzpResult.configured) {
      return res.status(503).json({
        success: false,
        configured: false,
        message: rzpResult.message,
      });
    }

    let qrResult = { qrAvailable: false };
    if (includeQr && !MOCK_PAYMENTS) {
      qrResult = await createRazorpayQrCode({
        amountInInr: amount,
        receiptNumber,
        description,
        userId: req.user._id,
      });
    }

    const payment = await Payment.create({
      user: req.user._id,
      paymentType,
      referenceId: referenceId || undefined,
      description,
      amount,
      platformFee: 0,
      totalAmount: amount,
      razorpayOrderId: rzpResult.order.id,
      qrCodeId: qrResult.qrAvailable ? qrResult.qrCodeId : undefined,
      qrImageUrl: qrResult.qrAvailable ? qrResult.qrImageUrl : undefined,
      qrExpiresAt: qrResult.qrAvailable ? qrResult.expiresAt : undefined,
      receiptNumber,
      status: 'created',
    });

    res.status(201).json({
      success: true,
      configured: true,
      mock: Boolean(rzpResult.mock),
      keyId: rzpResult.keyId,
      order: rzpResult.order,
      payment,
      qr: qrResult,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/verify
 * Verifies the Razorpay HMAC signature server-side (or accepts a mock order) before unlocking access. Idempotent.
 */
exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({
        success: false,
        message: 'Incomplete payment verification payload.',
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment order not found.' });
    }

    // Idempotent check: already verified
    if (payment.status === 'paid') {
      return res.status(200).json({
        success: true,
        alreadyProcessed: true,
        message: 'Payment already verified.',
        payment,
      });
    }

    const isSignatureValid =
      (MOCK_PAYMENTS && String(razorpayOrderId).startsWith('order_mock_')) ||
      verifyRazorpaySignature({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      });

    if (!isSignatureValid) {
      payment.status = 'failed';
      payment.failureReason = 'Razorpay signature verification failed.';
      await payment.save();

      if (payment.user) {
        const user = await require('../models/User').findById(payment.user);
        if (user) {
          await dispatchNotification({
            user,
            eventType: 'payment_failed',
            subject: 'CareerBridge Payment Verification Failed',
            message: `Payment verification failed for order ${razorpayOrderId} (Receipt: ${payment.receiptNumber}). No access was granted.`,
            sendEmailChannel: true,
            sendSmsChannel: false,
          });
        }
      }

      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed.',
      });
    }

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = 'paid';
    payment.verifiedAt = new Date();
    await payment.save();

    await fulfillVerifiedPayment(payment);

    if (payment.user) {
      const user = await require('../models/User').findById(payment.user);
      if (user) {
        await dispatchNotification({
          user,
          eventType: 'payment_confirmation',
          subject: `CareerBridge Payment Receipt — ${payment.receiptNumber}`,
          message: `We received INR ${payment.totalAmount} for "${payment.description}". Transaction ID: ${razorpayPaymentId}.`,
          sendEmailChannel: true,
          sendSmsChannel: true,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: MOCK_PAYMENTS ? 'Payment verified successfully! (mock mode)' : 'Payment verified successfully!',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/:paymentId/fail
 * Records failed or cancelled Checkout attempts transparently.
 */
exports.markPaymentFailed = async (req, res, next) => {
  try {
    const { reason, status = 'failed' } = req.body;
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }
    if (payment.status === 'paid') {
      return res.status(400).json({ success: false, message: 'Cannot fail a completed payment.' });
    }

    payment.status = status === 'cancelled' ? 'cancelled' : 'failed';
    payment.failureReason = reason || 'Payment was cancelled or failed at gateway.';
    await payment.save();

    res.status(200).json({ success: true, message: 'Payment status updated.', payment });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/qr/:paymentId/status
 * Polls genuine Razorpay QR status and unlocks access if captured.
 */
exports.checkQrStatus = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment || !payment.qrCodeId) {
      return res.status(404).json({ success: false, message: 'QR payment record not found.' });
    }

    if (payment.status === 'paid') {
      return res.status(200).json({ success: true, status: 'paid', payment });
    }

    const qrStatus = await fetchRazorpayQrStatus(payment.qrCodeId);
    if (!qrStatus.configured) {
      return res.status(503).json({ success: false, message: qrStatus.message });
    }

    const captured = qrStatus.payments.find((p) => p.status === 'captured');
    if (captured) {
      payment.status = 'paid';
      payment.razorpayPaymentId = captured.id;
      payment.verifiedAt = new Date();
      await payment.save();
      await fulfillVerifiedPayment(payment);
    } else if (qrStatus.qr.status === 'closed' || (payment.qrExpiresAt && new Date() > payment.qrExpiresAt)) {
      payment.status = 'expired';
      await payment.save();
    }

    res.status(200).json({
      success: true,
      status: payment.status,
      razorpayQrStatus: qrStatus.qr.status,
      payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/my
 */
exports.getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    const donations = await Donation.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, payments, donations });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/donations/create-order
 * Public/student donation flow using Razorpay Checkout (or a mock order) and optional QR.
 */
exports.createDonationOrder = async (req, res, next) => {
  try {
    const { donorName, donorEmail, donorPhone, purpose, message, amount, isAnonymous = false, includeQr = false } = req.body;
    const numAmount = Number(amount);
    if (!donorName || !donorEmail || Number.isNaN(numAmount) || numAmount < 10) {
      return res.status(400).json({
        success: false,
        message: 'Donor name, valid email, and minimum amount of INR 10 are required.',
      });
    }

    const receiptRef = generateReceiptNumber('DON');
    const rzpResult = MOCK_PAYMENTS
      ? buildMockOrder(numAmount)
      : await createRazorpayOrder({
          amountInInr: numAmount,
          receiptNumber: receiptRef,
          notes: { paymentType: 'donation', purpose: purpose || 'Student Sponsorship' },
        });

    if (!rzpResult.configured) {
      return res.status(503).json({
        success: false,
        configured: false,
        message: rzpResult.message,
      });
    }

    const donation = await Donation.create({
      user: req.user?._id || undefined,
      donorName: donorName.trim(),
      donorEmail: donorEmail.trim().toLowerCase(),
      donorPhone: donorPhone || '',
      purpose: purpose || 'Sponsor Student Career & Learning Sessions',
      message: message || '',
      amount: numAmount,
      status: 'pending',
      receiptReference: receiptRef,
      isAnonymous: Boolean(isAnonymous),
    });

    let qrResult = { qrAvailable: false };
    if (includeQr && !MOCK_PAYMENTS) {
      qrResult = await createRazorpayQrCode({
        amountInInr: numAmount,
        receiptNumber: receiptRef,
        description: `Donation: ${donation.purpose}`,
        userId: req.user?._id || 'guest',
      });
    }

    const payment = await Payment.create({
      user: req.user?._id || undefined,
      paymentType: 'donation',
      referenceId: donation._id,
      description: `Donation: ${donation.purpose}`,
      amount: numAmount,
      platformFee: 0,
      totalAmount: numAmount,
      razorpayOrderId: rzpResult.order.id,
      qrCodeId: qrResult.qrAvailable ? qrResult.qrCodeId : undefined,
      qrImageUrl: qrResult.qrAvailable ? qrResult.qrImageUrl : undefined,
      qrExpiresAt: qrResult.qrAvailable ? qrResult.expiresAt : undefined,
      receiptNumber: receiptRef,
      status: 'created',
    });

    donation.payment = payment._id;
    await donation.save();

    res.status(201).json({
      success: true,
      configured: true,
      mock: Boolean(rzpResult.mock),
      keyId: rzpResult.keyId,
      order: rzpResult.order,
      payment,
      donation,
      qr: qrResult,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/donations/public
 * Public transparent ledger of completed student-sponsorship donations.
 */
exports.getPublicDonations = async (req, res, next) => {
  try {
    const donations = await Donation.find({ status: 'completed' })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const summary = await Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    const safeList = donations.map((d) => ({
      _id: d._id,
      donorName: d.isAnonymous ? 'Anonymous Supporter' : d.donorName,
      purpose: d.purpose,
      message: d.message,
      amount: d.amount,
      receiptReference: d.receiptReference,
      createdAt: d.createdAt,
    }));

    res.status(200).json({
      success: true,
      donations: safeList,
      totalRaised: summary[0]?.totalAmount || 0,
      totalSupporters: summary[0]?.count || 0,
    });
  } catch (error) {
    next(error);
  }
};