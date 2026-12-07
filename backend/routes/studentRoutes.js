const express = require('express');
const studentController = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadAvatar } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, authorize('student'));

router.get('/dashboard', studentController.getStudentDashboard);
router.get('/performance', studentController.getPerformanceAnalytics);
router.get('/profile', studentController.getStudentProfile);
router.put('/profile', studentController.updateStudentProfile);
router.post('/avatar', uploadAvatar.single('avatar'), studentController.uploadStudentAvatar);

module.exports = router;
