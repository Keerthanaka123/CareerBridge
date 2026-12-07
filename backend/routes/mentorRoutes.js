const express = require('express');
const mentorController = require('../controllers/mentorController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadAvatar } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Public / Student discovery (only approved mentors)
router.get('/', mentorController.listApprovedMentors);
router.get('/dashboard', protect, authorize('mentor'), mentorController.getMentorDashboard);
router.put('/profile', protect, authorize('mentor'), mentorController.updateMentorProfile);
router.post(
  '/avatar',
  protect,
  authorize('mentor'),
  uploadAvatar.single('avatar'),
  mentorController.uploadMentorAvatar
);

// Bookings
router.post('/bookings', protect, authorize('student'), mentorController.createBooking);
router.get('/bookings/my', protect, authorize('student', 'mentor'), mentorController.getMyBookings);
router.patch(
  '/bookings/:id/status',
  protect,
  authorize('student', 'mentor', 'admin'),
  mentorController.updateBookingStatus
);

// Mentor details (keep after static routes)
router.get('/:id', mentorController.getMentorDetails);

module.exports = router;
