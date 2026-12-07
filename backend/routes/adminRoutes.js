const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// User's own in-app notifications
router.get('/my-notifications', protect, adminController.getMyNotifications);
router.patch('/my-notifications/:id/read', protect, adminController.markNotificationRead);

// Admin-only routes
router.use(protect, authorize('admin'));

router.get('/overview', adminController.getAdminOverview);
router.get('/users', adminController.getAllUsers);
router.patch('/users/:id/toggle-active', adminController.toggleUserActive);
router.post('/users/create-admin', adminController.createAdminUser);

router.get('/mentors', adminController.getMentorsAdmin);
router.patch('/mentors/:id/approval', adminController.updateMentorApproval);

router.get('/bookings', adminController.getAllBookingsAdmin);
router.get('/payments-donations', adminController.getAllPaymentsAndDonationsAdmin);
router.get('/analytics', adminController.getAnalyticsReports);

router.post('/notifications/announce', adminController.sendAnnouncement);
router.get('/notifications/logs', adminController.getNotificationLogsAdmin);

module.exports = router;
