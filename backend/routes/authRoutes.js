const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');
const {
  registerValidationRules,
  loginValidationRules,
  passwordResetRules,
  validateRequest,
} = require('../validators/authValidators');

router.post('/register', authLimiter, registerValidationRules, validateRequest, authController.register);
router.post('/login', authLimiter, loginValidationRules, validateRequest, authController.login);
router.get('/me', protect, authController.getMe);
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password/:token', authLimiter, passwordResetRules, validateRequest, authController.resetPassword);
router.put('/preferences', protect, authController.updateNotificationPreferences);

module.exports = router;
