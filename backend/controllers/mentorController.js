const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { sendEmail, sendSMS, createInAppNotification } = require('../services/notificationService');

exports.listApprovedMentors = async (req, res, next) => {
  try {
    const { search, expertise, minRating, maxPrice, category } = req.query;
    const filter = { approvalStatus: 'approved' };

    if (expertise) {
      filter.expertise = { $regex: expertise, $options: 'i' };
    }
    if (minRating) {
      filter.averageRating = { $gte: Number(minRating) };
    }

    const profiles = await MentorProfile.find(filter)
      .populate({
        path: 'user',
        match: { isActive: true },
        select: 'fullName email avatar',
      })
      .sort({ averageRating: -1, totalSessionsCompleted: -1 });

    let mentors = profiles.filter((p) => p.user);

    if (search) {
      const q = search.toLowerCase();
      mentors = mentors.filter(
        (m) =>
          m.user.fullName.toLowerCase().includes(q) ||
          (m.title && m.title.toLowerCase().includes(q)) ||
          (m.company && m.company.toLowerCase().includes(q)) ||
          (m.expertise || []).some((e) => e.toLowerCase().includes(q))
      );
    }

    if (category && category !== 'All') {
      mentors = mentors.filter((m) =>
        (m.services || []).some((s) => s.isActive && s.category === category)
      );
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const maxP = Number(maxPrice);
      mentors = mentors.filter((m) =>
        (m.services || []).some((s) => s.isActive && s.price <= maxP)
      );
    }

    return res.status(200).json({ success: true, mentors });
  } catch (error) {
    return next(error);
  }
};

exports.getMentorDetails = async (req, res, next) => {
  try {
    const profile = await MentorProfile.findOne({
      _id: req.params.id,
      approvalStatus: 'approved',
    }).populate('user', 'fullName email avatar isActive');

    if (!profile || !profile.user || !profile.user.isActive) {
      return res.status(404).json({ success: false, message: 'Approved mentor not found.' });
    }

    const reviews = await Review.find({
      mentor: profile.user._id,
      moderationStatus: 'approved',
    })
      .populate('student', 'fullName avatar')
      .sort({ createdAt: -1 });

    // Also include booked slots for upcoming 14 days so frontend can gray out taken slots
    const activeBookings = await Booking.find({
      mentor: profile.user._id,
      status: { $in: ['awaiting_payment', 'pending', 'confirmed', 'completed'] },
    }).select('date timeSlot');

    return res.status(200).json({
      success: true,
      mentor: profile,
      reviews,
      bookedSlots: activeBookings,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMentorDashboard = async (req, res, next) => {
  try {
    let profile = await MentorProfile.findOne({ user: req.user._id }).populate(
      'user',
      'fullName email phone avatar'
    );
    if (!profile) {
      profile = await MentorProfile.create({ user: req.user._id });
      profile = await MentorProfile.findById(profile._id).populate(
        'user',
        'fullName email phone avatar'
      );
    }

    const bookings = await Booking.find({ mentor: req.user._id })
      .populate('student', 'fullName email phone avatar')
      .sort({ createdAt: -1 });

    const reviews = await Review.find({ mentor: req.user._id })
      .populate('student', 'fullName avatar')
      .sort({ createdAt: -1 });

    const pendingRequests = bookings.filter((b) => b.status === 'pending');
    const upcomingSessions = bookings.filter((b) => b.status === 'confirmed');
    const completedSessions = bookings.filter((b) => b.status === 'completed');
    const totalEarnings = completedSessions.reduce(
      (sum, b) => sum + (b.paymentStatus === 'paid' ? b.price : 0),
      0
    );

    return res.status(200).json({
      success: true,
      profile,
      stats: {
        pendingCount: pendingRequests.length,
        upcomingCount: upcomingSessions.length,
        completedCount: completedSessions.length,
        totalEarnings,
        averageRating: profile.averageRating,
        totalReviews: profile.totalReviews,
      },
      bookings,
      reviews,
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateMentorProfile = async (req, res, next) => {
  try {
    const {
      fullName,
      title,
      company,
      qualifications,
      experienceYears,
      expertise,
      bio,
      linkedInUrl,
      services,
      availabilitySlots,
    } = req.body;

    if (fullName && fullName.trim().length >= 3) {
      await User.findByIdAndUpdate(req.user._id, { fullName: fullName.trim() });
    }

    const updateDoc = {};
    if (title !== undefined) updateDoc.title = title;
    if (company !== undefined) updateDoc.company = company;
    if (qualifications !== undefined) updateDoc.qualifications = qualifications;
    if (experienceYears !== undefined) updateDoc.experienceYears = Number(experienceYears);
    if (Array.isArray(expertise)) updateDoc.expertise = expertise;
    if (bio !== undefined) updateDoc.bio = bio;
    if (linkedInUrl !== undefined) updateDoc.linkedInUrl = linkedInUrl;
    if (Array.isArray(services)) updateDoc.services = services;
    if (Array.isArray(availabilitySlots)) updateDoc.availabilitySlots = availabilitySlots;

    const profile = await MentorProfile.findOneAndUpdate(
      { user: req.user._id },
      updateDoc,
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'fullName email phone avatar');

    return res.status(200).json({
      success: true,
      message: 'Mentor profile updated successfully.',
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

exports.uploadMentorAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a valid image file.' });
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await User.findByIdAndUpdate(req.user._id, { avatar: avatarUrl });
    return res.status(200).json({
      success: true,
      message: 'Profile picture updated.',
      avatar: avatarUrl,
    });
  } catch (error) {
    return next(error);
  }
};

exports.createBooking = async (req, res, next) => {
  try {
    const { mentorProfileId, serviceId, date, timeSlot, notes } = req.body;

    const mentorProfile = await MentorProfile.findOne({
      _id: mentorProfileId,
      approvalStatus: 'approved',
    }).populate('user');

    if (!mentorProfile || !mentorProfile.user || !mentorProfile.user.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Only approved and active mentors can be booked.',
      });
    }

    if (mentorProfile.user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot book your own session.' });
    }

    const service = mentorProfile.services.id(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({ success: false, message: 'Selected mentor service is unavailable.' });
    }

    // Check existing active booking for double-booking prevention
    const existing = await Booking.findOne({
      mentor: mentorProfile.user._id,
      date,
      timeSlot,
      status: { $in: ['awaiting_payment', 'pending', 'confirmed', 'completed'] },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked. Please select another slot.',
      });
    }

    const isFree = Number(service.price) === 0;
    const booking = await Booking.create({
      student: req.user._id,
      mentor: mentorProfile.user._id,
      mentorProfile: mentorProfile._id,
      serviceId: service._id,
      serviceTitle: service.title,
      serviceCategory: service.category,
      date,
      timeSlot,
      price: service.price,
      notes: notes || '',
      status: isFree ? 'pending' : 'awaiting_payment',
      paymentStatus: isFree ? 'free' : 'pending',
    });

    if (isFree) {
      await createInAppNotification({
        userId: mentorProfile.user._id,
        category: 'booking',
        title: 'New Booking Request',
        message: `${req.user.fullName} requested ${service.title} on ${date} (${timeSlot}).`,
      });
      await sendEmail({
        userId: req.user._id,
        to: req.user.email,
        subject: 'CareerBridge — Booking Request Submitted',
        text: `Your free session booking (${service.title}) with ${mentorProfile.user.fullName} on ${date} at ${timeSlot} is pending mentor approval.`,
        category: 'booking',
        userPreferences: req.user.notificationPreferences,
      });
    }

    return res.status(201).json({
      success: true,
      requiresPayment: !isFree,
      booking,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This time slot was just booked by another user. Please choose a different slot.',
      });
    }
    return next(error);
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'mentor' ? { mentor: req.user._id } : { student: req.user._id };

    const bookings = await Booking.find(query)
      .populate('student', 'fullName email phone avatar')
      .populate('mentor', 'fullName email phone avatar')
      .populate('mentorProfile', 'title company averageRating')
      .sort({ createdAt: -1 });

    // Check which completed bookings already have a review
    const bookingIds = bookings.map((b) => b._id);
    const reviews = await Review.find({ booking: { $in: bookingIds } }).select('booking');
    const reviewedSet = new Set(reviews.map((r) => r.booking.toString()));

    const enriched = bookings.map((b) => ({
      ...b.toObject(),
      hasReview: reviewedSet.has(b._id.toString()),
    }));

    return res.status(200).json({ success: true, bookings: enriched });
  } catch (error) {
    return next(error);
  }
};

exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { status, meetingLink, cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id)
      .populate('student')
      .populate('mentor');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const isMentor = booking.mentor._id.toString() === req.user._id.toString();
    const isStudent = booking.student._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isMentor && !isStudent && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this booking.' });
    }

    if (isStudent && status !== 'cancelled') {
      return res.status(403).json({ success: false, message: 'Students can only cancel their bookings.' });
    }

    if (isMentor && !['confirmed', 'rejected', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid booking status transition.' });
    }

    if (status === 'confirmed' && booking.price > 0 && booking.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Paid bookings cannot be confirmed until payment is verified.',
      });
    }

    booking.status = status;
    if (meetingLink !== undefined) booking.meetingLink = meetingLink;
    if (cancellationReason) booking.cancellationReason = cancellationReason;
    await booking.save();

    if (status === 'completed') {
      const earned = booking.paymentStatus === 'paid' ? booking.price : 0;
      await MentorProfile.findOneAndUpdate(
        { user: booking.mentor._id },
        { $inc: { totalSessionsCompleted: 1, totalEarnings: earned } }
      );
    }

    const notifyTarget = isStudent ? booking.mentor : booking.student;
    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

    await createInAppNotification({
      userId: notifyTarget._id,
      category: 'booking',
      title: `Booking ${statusLabel}`,
      message: `Your session "${booking.serviceTitle}" on ${booking.date} (${booking.timeSlot}) is now ${status}.`,
    });

    const emailCategory = status === 'cancelled' || status === 'rejected' ? 'booking' : 'booking';
    await sendEmail({
      userId: notifyTarget._id,
      to: notifyTarget.email,
      subject: `CareerBridge — Booking ${statusLabel}`,
      text: `Hi ${notifyTarget.fullName}, your booking "${booking.serviceTitle}" on ${booking.date} (${booking.timeSlot}) is now ${status}.${
        meetingLink ? ` Meeting link: ${meetingLink}` : ''
      }`,
      category: emailCategory,
      userPreferences: notifyTarget.notificationPreferences,
    });

    if (status === 'confirmed') {
      await sendSMS({
        userId: booking.student._id,
        to: booking.student.phone,
        message: `CareerBridge: Your session "${booking.serviceTitle}" on ${booking.date} at ${booking.timeSlot} is confirmed.`,
        category: 'booking',
        userPreferences: booking.student.notificationPreferences,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Booking marked as ${status}.`,
      booking,
    });
  } catch (error) {
    return next(error);
  }
};
