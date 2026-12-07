const Review = require('../models/Review');
const Booking = require('../models/Booking');
const MentorProfile = require('../models/MentorProfile');

async function recalculateMentorRating(mentorUserId) {
  const approvedReviews = await Review.find({
    mentor: mentorUserId,
    moderationStatus: 'approved',
  });
  const totalReviews = approvedReviews.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (
            approvedReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(2)
        )
      : 0;

  await MentorProfile.findOneAndUpdate(
    { user: mentorUserId },
    { averageRating, totalReviews }
  );
}

exports.createReview = async (req, res, next) => {
  try {
    const { bookingId, rating, comment } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId,
      student: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found for your account.',
      });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'You can only submit a verified review after the session is completed.',
      });
    }

    const existing = await Review.findOne({ booking: booking._id });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a review for this booking.',
      });
    }

    const review = await Review.create({
      student: req.user._id,
      mentor: booking.mentor,
      booking: booking._id,
      serviceTitle: booking.serviceTitle,
      rating: Number(rating),
      comment,
      isVerifiedBooking: true,
    });

    await recalculateMentorRating(booking.mentor);

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your verified review has been published.',
      review,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMyReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ student: req.user._id })
      .populate('mentor', 'fullName avatar')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, reviews });
  } catch (error) {
    return next(error);
  }
};

exports.getAllReviewsAdmin = async (_req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate('student', 'fullName email')
      .populate('mentor', 'fullName email')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, reviews });
  } catch (error) {
    return next(error);
  }
};

exports.moderateReview = async (req, res, next) => {
  try {
    const { moderationStatus, moderationNote } = req.body;
    if (!['approved', 'flagged', 'hidden'].includes(moderationStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid moderation status.' });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { moderationStatus, moderationNote: moderationNote || '' },
      { new: true }
    );
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });

    await recalculateMentorRating(review.mentor);

    return res.status(200).json({
      success: true,
      message: `Review moderation status updated to ${moderationStatus}.`,
      review,
    });
  } catch (error) {
    return next(error);
  }
};
