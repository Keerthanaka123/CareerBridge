const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Module = require('../models/Module');
const MentorProfile = require('../models/MentorProfile');
const Review = require('../models/Review');
const Test = require('../models/Test');
const Puzzle = require('../models/Puzzle');
const { dispatchNotification } = require('../services/notificationService');

/**
 * GET /api/public/landing
 * Public landing page aggregate data from MongoDB.
 */
router.get('/landing', async (req, res, next) => {
  try {
    const [categories, featuredModules, featuredMentors, testimonials, testsCount, puzzlesCount] =
      await Promise.all([
        Category.find({ isActive: true }).sort({ order: 1 }).lean(),
        Module.find({ isPublished: true }).populate('category', 'name').limit(6).lean(),
        MentorProfile.find({ approvalStatus: 'approved' })
          .populate('user', 'fullName isActive')
          .sort({ ratingAverage: -1 })
          .limit(4)
          .lean(),
        Review.find({ moderationStatus: 'approved', rating: { $gte: 4 } })
          .populate('student', 'fullName')
          .populate('mentor', 'fullName')
          .sort({ createdAt: -1 })
          .limit(6)
          .lean(),
        Test.countDocuments({ isPublished: true }),
        Puzzle.countDocuments({ isPublished: true }),
      ]);

    const activeMentors = featuredMentors
      .filter((m) => m.user?.isActive)
      .map((m) => ({
        _id: m._id,
        fullName: m.user.fullName,
        professionalTitle: m.professionalTitle,
        company: m.company,
        experienceYears: m.experienceYears,
        expertise: m.expertise,
        ratingAverage: m.ratingAverage,
        ratingCount: m.ratingCount,
        profilePicture: m.profilePicture,
        startingPrice: m.services?.length ? Math.min(...m.services.map((s) => s.price)) : 0,
      }));

    res.status(200).json({
      success: true,
      categories,
      featuredModules,
      featuredMentors: activeMentors,
      testimonials,
      counts: {
        categories: categories.length,
        modules: featuredModules.length,
        tests: testsCount,
        puzzles: puzzlesCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/public/contact
 * Public contact inquiry form handler.
 */
router.post('/contact', async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and message are required.',
      });
    }

    const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@careerbridge.edu';
    await dispatchNotification({
      email: adminEmail,
      eventType: 'contact_inquiry',
      subject: `CareerBridge Contact Inquiry: ${subject || 'General'}`,
      message: `From: ${name} (${email})\n\n${message}`,
      sendEmailChannel: true,
      sendSmsChannel: false,
    });

    res.status(200).json({
      success: true,
      message: 'Thank you for reaching out! Our team has received your inquiry.',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
