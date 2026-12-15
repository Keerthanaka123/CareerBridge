const express = require('express');
const router = express.Router();
const paymentDonationController = require('../controllers/paymentDonationController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.get('/payments/config', paymentDonationController.getPaymentConfig);
router.post('/payments/create-order', protect, paymentDonationController.createOrder);
router.post('/payments/verify', optionalAuth, paymentDonationController.verifyPayment);
router.post('/payments/:paymentId/fail', optionalAuth, paymentDonationController.markPaymentFailed);
router.get('/payments/qr/:paymentId/status', optionalAuth, paymentDonationController.checkQrStatus);
router.get('/payments/my', protect, paymentDonationController.getMyPayments);

router.post('/donations/create-order', optionalAuth, paymentDonationController.createDonationOrder);
router.get('/donations/public', paymentDonationController.getPublicDonations);

module.exports = router;
