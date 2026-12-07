const express = require('express');
const paymentController = require('../controllers/paymentController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/config', paymentController.getPaymentConfig);
router.get('/donations/summary', paymentController.getPublicDonationsSummary);
router.post('/create-order', optionalAuth, paymentController.createPaymentOrder);
router.post('/create-qr', optionalAuth, paymentController.createQrPayment);
router.post('/verify', optionalAuth, paymentController.verifyPayment);
router.post('/cancel', optionalAuth, paymentController.markPaymentCancelledOrFailed);
router.get('/my', protect, paymentController.getMyPayments);

module.exports = router;
