const express = require('express');
const router = express.Router();
const mentorController = require('../controllers/mentorController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadImage } = require('../middleware/uploadMiddleware');

// Public / Student discovery routes
router.get('/discover', mentorController.discoverMentors);
router.get('/public/:id', mentorController.getMentorPublicProfile);

// Mentor portal protected routes
router.use(protect, authorize('mentor'));
router.get('/dashboard', mentorController.getMentorDashboard);
router.put('/profile', mentorController.updateMentorProfile);
router.post('/profile/avatar', uploadImage.single('avatar'), mentorController.uploadMentorAvatar);
router.post('/services', mentorController.addService);
router.delete('/services/:serviceId', mentorController.deleteService);
router.post('/slots', mentorController.addAvailableSlot);
router.delete('/slots/:slotId', mentorController.deleteAvailableSlot);
router.put('/bookings/:bookingId/status', mentorController.updateBookingStatus);

module.exports = router;
