const express = require('express');
const router = express.Router();
const chatNotificationController = require('../controllers/chatNotificationController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { chatbotLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/chat/ask', chatbotLimiter, optionalAuth, chatNotificationController.askChatbot);
router.get('/chat/history', protect, chatNotificationController.getChatHistory);
router.delete('/chat/history', protect, chatNotificationController.clearChatHistory);

router.get('/notifications/my', protect, chatNotificationController.getMyNotifications);
router.put('/notifications/:id/read', protect, chatNotificationController.markNotificationRead);

module.exports = router;
