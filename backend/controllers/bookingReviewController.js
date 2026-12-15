const MentorProfile = require('../models/MentorProfile');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { dispatchNotification } = require('../services/notificationService');

/**
 * POST /api/bookings
 * Student books an approved mentor's service & available slot.
 * Atomically marks the slot booked to prevent double booking.
 */
exports.createBooking = async (req, res, next) => {
  try {
    const { mentorProfileId, serviceId, slotId, notes } = req.body;

    const mentorProfile = await MentorProfile.findById(mentorProfileId).populate('user', 'fullName email phone isActive');
    if (!mentorProfile || mentorProfile.approvalStatus !== 'approved' || !mentorProfile.user?.isActive) {
      return res.status(404).json({ success: false, message: 'Approved mentor not found.' });
    }

    if (String(mentorProfile.user._id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot book your own session.' });
    }

    const service = mentorProfile.services.id(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({ success: false, message: 'Selected mentor service not found.' });
    }

    // Atomically reserve the slot only if isBooked is currently false
    const updatedProfile = await MentorProfile.findOneAndUpdate(
      {
        _id: mentorProfileId,
        availableSlots: { $elemMatch: { _id: slotId, isBooked: false } },
      },
      {
        $set: { 'availableSlots.$.isBooked': true },
      },
      { new: true }
    );

    if (!updatedProfile) {
      return res.status(409).json({
        success: false,
        message: 'This time slot has already been booked. Please select another slot.',
      });
    }

    const slot = mentorProfile.availableSlots.id(slotId);
    const isFree = service.price === 0;

    try {
      const booking = await Booking.create({
        student: req.user._id,
        mentor: mentorProfile.user._id,
        mentorProfile: mentorProfile._id,
        serviceId: service._id,
        serviceTitle: service.title,
        serviceCategory: service.category,
        slotId: slot._id,
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        price: service.price,
        notes: notes || '',
        paymentStatus: isFree ? 'free' : 'pending',
        status: isFree ? 'pending' : 'pending_payment',
      });

      if (isFree) {
        await dispatchNotification({
          user: req.user,
          eventType: 'booking_confirmation',
          subject: `Booking Request Sent — ${service.title}`,
          message: `Your free session "${service.title}" with ${mentorProfile.user.fullName} on ${slot.date} at ${slot.startTime} is awaiting mentor confirmation.`,
          sendEmailChannel: true,
          sendSmsChannel: true,
        });
      }

      return res.status(201).json({
        success: true,
        requiresPayment: !isFree,
        message: isFree
          ? 'Booking submitted! Awaiting mentor confirmation.'
          : 'Slot reserved! Please complete payment to confirm your booking.',
        booking,
      });
    } catch (err) {
      // Rollback slot lock if booking document creation fails
      await MentorProfile.updateOne(
        { _id: mentorProfileId, 'availableSlots._id': slotId },
        { $set: { 'availableSlots.$.isBooked': false } }
      );
      throw err;
    }
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings/my
 */
exports.getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ student: req.user._id })
      .populate('mentor', 'fullName email')
      .populate('mentorProfile', 'professionalTitle company profilePicture')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/bookings/:id/cancel
 */
exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking || String(booking.student) !== String(req.user._id)) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }
    if (['completed', 'cancelled', 'rejected'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: `Booking is already ${booking.status}.` });
    }

    booking.status = 'cancelled';
    booking.cancellationReason = req.body.reason || 'Cancelled by student';
    await booking.save();

    await MentorProfile.updateOne(
      { _id: booking.mentorProfile, 'availableSlots._id': booking.slotId },
      { $set: { 'availableSlots.$.isBooked': false } }
    );

    await dispatchNotification({
      user: req.user,
      eventType: 'booking_cancellation',
      subject: `Booking Cancelled — ${booking.serviceTitle}`,
      message: `Your session "${booking.serviceTitle}" scheduled for ${booking.date} at ${booking.startTime} has been cancelled.`,
      sendEmailChannel: true,
      sendSmsChannel: false,
    });

    res.status(200).json({ success: true, message: 'Booking cancelled and slot released.', booking });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/reviews
 * Only students with a COMPLETED booking for the relevant service can submit a verified review.
 */
exports.createReview = async (req, res, next) => {
  try {
    const { bookingId, rating, comment } = req.body;
    const booking = await Booking.findById(bookingId);

    if (!booking || String(booking.student) !== String(req.user._id)) {
      return res.status(404).json({ success: false, message: 'Completed booking not found.' });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'You can only submit a verified review after the session is completed.',
      });
    }

    const existingReview = await Review.findOne({ booking: booking._id });
    if (existingReview || booking.hasReviewed) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a review for this booking.',
      });
    }

    const numRating = Number(rating);
    if (Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const review = await Review.create({
      student: req.user._id,
      mentor: booking.mentor,
      mentorProfile: booking.mentorProfile,
      booking: booking._id,
      serviceTitle: booking.serviceTitle,
      rating: numRating,
      comment: comment.trim(),
    });

    booking.hasReviewed = true;
    await booking.save();

    // Recalculate mentor rating average from approved reviews
    const stats = await Review.aggregate([
      { $match: { mentorProfile: booking.mentorProfile, moderationStatus: 'approved' } },
      { $group: { _id: '$mentorProfile', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    if (stats.length > 0) {
      await MentorProfile.findByIdAndUpdate(booking.mentorProfile, {
        ratingAverage: Math.round(stats[0].avg * 10) / 10,
        ratingCount: stats[0].count,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Thank you! Your verified review has been published.',
      review,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reviews/my
 */
exports.getMyReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ student: req.user._id })
      .populate('mentor', 'fullName')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
};
