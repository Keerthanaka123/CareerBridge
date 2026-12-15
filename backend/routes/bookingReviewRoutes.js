const express = require('express');
const router = express.Router();
const bookingReviewController = require('../controllers/bookingReviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/bookings', protect, authorize('student'), bookingReviewController.createBooking);
router.get('/bookings/my', protect, authorize('student'), bookingReviewController.getMyBookings);
router.put('/bookings/:id/cancel', protect, authorize('student'), bookingReviewController.cancelBooking);

router.post('/reviews', protect, authorize('student'), bookingReviewController.createReview);
router.get('/reviews/my', protect, authorize('student'), bookingReviewController.getMyReviews);

module.exports = router;
