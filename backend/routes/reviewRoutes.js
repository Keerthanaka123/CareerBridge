const express = require('express');
const reviewController = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, authorize('student'), reviewController.createReview);
router.get('/my', protect, authorize('student'), reviewController.getMyReviews);

router.get('/admin/all', protect, authorize('admin'), reviewController.getAllReviewsAdmin);
router.patch('/admin/:id/moderate', protect, authorize('admin'), reviewController.moderateReview);

module.exports = router;
