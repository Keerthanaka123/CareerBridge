const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { dispatchNotification } = require('../services/notificationService');

/**
 * GET /api/mentors (Public/Student)
 * Lists ONLY approved mentors with search, category, price, and rating filters.
 */
exports.discoverMentors = async (req, res, next) => {
  try {
    const { search, category, minRating, maxPrice } = req.query;
    const filter = { approvalStatus: 'approved' };

    if (minRating) {
      filter.ratingAverage = { $gte: Number(minRating) };
    }
    if (category) {
      filter.$or = [
        { expertise: { $regex: category, $options: 'i' } },
        { 'services.category': category },
      ];
    }

    let mentors = await MentorProfile.find(filter)
      .populate('user', 'fullName email isActive')
      .sort({ ratingAverage: -1, completedSessionsCount: -1 })
      .lean();

    mentors = mentors.filter((m) => m.user && m.user.isActive);

    if (search) {
      const q = search.toLowerCase();
      mentors = mentors.filter(
        (m) =>
          m.user.fullName.toLowerCase().includes(q) ||
          (m.professionalTitle || '').toLowerCase().includes(q) ||
          (m.company || '').toLowerCase().includes(q) ||
          (m.expertise || []).some((e) => e.toLowerCase().includes(q))
      );
    }

    if (maxPrice) {
      const limit = Number(maxPrice);
      mentors = mentors.filter((m) =>
        (m.services || []).some((s) => s.isActive && s.price <= limit)
      );
    }

    const formatted = mentors.map((m) => {
      const activeServices = (m.services || []).filter((s) => s.isActive);
      const minPrice = activeServices.length
        ? Math.min(...activeServices.map((s) => s.price))
        : 0;
      const openSlotsCount = (m.availableSlots || []).filter((s) => !s.isBooked).length;

      return {
        _id: m._id,
        userId: m.user._id,
        fullName: m.user.fullName,
        professionalTitle: m.professionalTitle,
        company: m.company,
        qualifications: m.qualifications,
        experienceYears: m.experienceYears,
        expertise: m.expertise,
        bio: m.bio,
        profilePicture: m.profilePicture,
        ratingAverage: m.ratingAverage,
        ratingCount: m.ratingCount,
        completedSessionsCount: m.completedSessionsCount,
        startingPrice: minPrice,
        services: activeServices,
        openSlotsCount,
      };
    });

    res.status(200).json({ success: true, mentors: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/mentors/:id (Public/Student)
 * Full mentor profile with services, unbooked slots, and approved reviews.
 */
exports.getMentorPublicProfile = async (req, res, next) => {
  try {
    const mentorProfile = await MentorProfile.findById(req.params.id)
      .populate('user', 'fullName isActive')
      .lean();

    if (!mentorProfile || mentorProfile.approvalStatus !== 'approved' || !mentorProfile.user?.isActive) {
      return res.status(404).json({ success: false, message: 'Approved mentor not found.' });
    }

    const reviews = await Review.find({
      mentorProfile: mentorProfile._id,
      moderationStatus: 'approved',
    })
      .populate('student', 'fullName')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      mentor: {
        ...mentorProfile,
        fullName: mentorProfile.user.fullName,
        services: (mentorProfile.services || []).filter((s) => s.isActive),
        availableSlots: (mentorProfile.availableSlots || []).filter((s) => !s.isBooked),
      },
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/mentor/dashboard (Mentor Portal)
 */
exports.getMentorDashboard = async (req, res, next) => {
  try {
    let profile = await MentorProfile.findOne({ user: req.user._id }).lean();
    if (!profile) {
      profile = await MentorProfile.create({ user: req.user._id, approvalStatus: 'pending' });
    }

    const [bookings, reviews] = await Promise.all([
      Booking.find({ mentor: req.user._id })
        .populate('student', 'fullName email phone')
        .sort({ createdAt: -1 })
        .lean(),
      Review.find({ mentor: req.user._id })
        .populate('student', 'fullName')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const pendingRequests = bookings.filter((b) => b.status === 'pending');
    const upcomingSessions = bookings.filter((b) => b.status === 'confirmed');
    const completedSessions = bookings.filter((b) => b.status === 'completed');

    res.status(200).json({
      success: true,
      profile,
      stats: {
        approvalStatus: profile.approvalStatus,
        pendingRequestsCount: pendingRequests.length,
        upcomingSessionsCount: upcomingSessions.length,
        completedSessionsCount: completedSessions.length,
        totalEarnings: profile.totalEarnings || 0,
        ratingAverage: profile.ratingAverage || 0,
        ratingCount: profile.ratingCount || 0,
      },
      bookings,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/mentor/profile (Mentor Portal)
 */
exports.updateMentorProfile = async (req, res, next) => {
  try {
    const {
      fullName,
      professionalTitle,
      company,
      qualifications,
      experienceYears,
      expertise,
      bio,
      linkedinUrl,
      profilePicture,
    } = req.body;

    if (fullName && fullName.trim().length >= 3 && fullName.trim().length <= 50) {
      await User.findByIdAndUpdate(req.user._id, { fullName: fullName.trim() });
    }

    const parsedExpertise = Array.isArray(expertise)
      ? expertise
      : typeof expertise === 'string'
      ? expertise
          .split(',')
          .map((e) => e.trim())
          .filter(Boolean)
      : undefined;

    const updateData = {};
    if (professionalTitle !== undefined) updateData.professionalTitle = professionalTitle;
    if (company !== undefined) updateData.company = company;
    if (qualifications !== undefined) updateData.qualifications = qualifications;
    if (experienceYears !== undefined) updateData.experienceYears = Number(experienceYears);
    if (parsedExpertise !== undefined) updateData.expertise = parsedExpertise;
    if (bio !== undefined) updateData.bio = bio;
    if (linkedinUrl !== undefined) updateData.linkedinUrl = linkedinUrl;
    if (profilePicture !== undefined) updateData.profilePicture = profilePicture;

    const profile = await MentorProfile.findOneAndUpdate(
      { user: req.user._id },
      updateData,
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      message: 'Mentor profile saved successfully.',
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/mentor/profile/avatar (Mentor Portal)
 */
exports.uploadMentorAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a valid image.' });
    }
    const imageUrl = `/uploads/images/${req.file.filename}`;
    const profile = await MentorProfile.findOneAndUpdate(
      { user: req.user._id },
      { profilePicture: imageUrl },
      { new: true, upsert: true }
    );
    await User.findByIdAndUpdate(req.user._id, { avatarUrl: imageUrl });

    res.status(200).json({
      success: true,
      message: 'Profile picture uploaded.',
      profilePicture: imageUrl,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/mentor/services
 */
exports.addService = async (req, res, next) => {
  try {
    const { title, category, description, durationMinutes, price } = req.body;
    if (!title || !description || price === undefined) {
      return res.status(400).json({ success: false, message: 'Title, description, and price are required.' });
    }

    const profile = await MentorProfile.findOne({ user: req.user._id });
    profile.services.push({
      title,
      category: category || 'Career Guidance',
      description,
      durationMinutes: Number(durationMinutes) || 45,
      price: Number(price),
      isActive: true,
    });
    await profile.save();

    res.status(201).json({ success: true, message: 'Service added.', services: profile.services });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/mentor/services/:serviceId
 */
exports.deleteService = async (req, res, next) => {
  try {
    const profile = await MentorProfile.findOne({ user: req.user._id });
    profile.services = profile.services.filter((s) => String(s._id) !== req.params.serviceId);
    await profile.save();
    res.status(200).json({ success: true, message: 'Service removed.', services: profile.services });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/mentor/slots
 */
exports.addAvailableSlot = async (req, res, next) => {
  try {
    const { date, startTime, endTime } = req.body;
    if (!date || !startTime || !endTime) {
      return res.status(400).json({ success: false, message: 'Date, start time, and end time are required.' });
    }

    const profile = await MentorProfile.findOne({ user: req.user._id });
    const duplicate = profile.availableSlots.some(
      (s) => s.date === date && s.startTime === startTime
    );
    if (duplicate) {
      return res.status(409).json({ success: false, message: 'This time slot already exists.' });
    }

    profile.availableSlots.push({ date, startTime, endTime, isBooked: false });
    await profile.save();

    res.status(201).json({ success: true, message: 'Time slot added.', availableSlots: profile.availableSlots });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/mentor/slots/:slotId
 */
exports.deleteAvailableSlot = async (req, res, next) => {
  try {
    const profile = await MentorProfile.findOne({ user: req.user._id });
    const slot = profile.availableSlots.id(req.params.slotId);
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Slot not found.' });
    }
    if (slot.isBooked) {
      return res.status(400).json({ success: false, message: 'Cannot remove an already booked slot.' });
    }
    profile.availableSlots = profile.availableSlots.filter((s) => String(s._id) !== req.params.slotId);
    await profile.save();
    res.status(200).json({ success: true, message: 'Time slot removed.', availableSlots: profile.availableSlots });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/mentor/bookings/:bookingId/status
 * Allows mentor to accept, reject, or mark a session completed.
 */
exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { status, meetingLink, cancellationReason } = req.body;
    const allowed = ['confirmed', 'rejected', 'completed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid booking status update.' });
    }

    const booking = await Booking.findById(req.params.bookingId).populate('student', 'fullName email phone notificationPreferences');
    if (!booking || String(booking.mentor) !== String(req.user._id)) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    booking.status = status;
    if (meetingLink) booking.meetingLink = meetingLink;
    if (cancellationReason) booking.cancellationReason = cancellationReason;
    await booking.save();

    // Release slot if rejected
    if (status === 'rejected') {
      await MentorProfile.updateOne(
        { _id: booking.mentorProfile, 'availableSlots._id': booking.slotId },
        { $set: { 'availableSlots.$.isBooked': false } }
      );
    }

    // Increment mentor earnings & completed count when completed
    if (status === 'completed') {
      await MentorProfile.findByIdAndUpdate(booking.mentorProfile, {
        $inc: {
          completedSessionsCount: 1,
          totalEarnings: booking.paymentStatus === 'paid' ? booking.price : 0,
        },
      });
    }

    await dispatchNotification({
      user: booking.student,
      eventType: `booking_${status}`,
      subject: `CareerBridge Session ${status.toUpperCase()} — ${booking.serviceTitle}`,
      message: `Your mentorship session "${booking.serviceTitle}" on ${booking.date} at ${booking.startTime} has been marked as ${status}.${meetingLink ? ` Meeting link: ${meetingLink}` : ''}`,
      sendEmailChannel: true,
      sendSmsChannel: true,
    });

    res.status(200).json({
      success: true,
      message: `Booking marked as ${status}.`,
      booking,
    });
  } catch (error) {
    next(error);
  }
};
