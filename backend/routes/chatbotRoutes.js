const express = require('express');
const chatbotController = require('../controllers/chatbotController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { chatbotLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.post('/message', chatbotLimiter, optionalAuth, chatbotController.sendChatMessage);
router.get('/history', protect, chatbotController.getChatHistory);
router.delete('/history', protect, chatbotController.clearChatHistory);

module.exports = router;
