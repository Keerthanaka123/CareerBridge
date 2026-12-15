const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('student'));

router.get('/dashboard', studentController.getDashboard);
router.get('/performance', studentController.getPerformanceAnalytics);
router.get('/profile', studentController.getProfile);
router.put('/profile', studentController.updateProfile);
router.get('/downloads', studentController.getMyDownloads);

module.exports = router;
