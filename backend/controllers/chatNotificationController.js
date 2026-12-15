const ChatConversation = require('../models/ChatConversation');
const Notification = require('../models/Notification');
const { generateAssistantReply } = require('../services/aiService');

/**
 * POST /api/chat/ask
 * CareerBridge Assistant endpoint. Saves history for logged-in users.
 */
exports.askChatbot = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a question.' });
    }

    const cleanMessage = String(message).trim().slice(0, 1500);
    let conversation = null;
    let history = [];

    if (req.user) {
      conversation = await ChatConversation.findOne({ user: req.user._id });
      if (!conversation) {
        conversation = await ChatConversation.create({ user: req.user._id, messages: [] });
      }
      history = conversation.messages || [];
    }

    const aiResult = await generateAssistantReply({
      message: cleanMessage,
      history,
    });

    if (conversation) {
      conversation.messages.push(
        { role: 'user', content: cleanMessage, provider: 'user' },
        { role: 'assistant', content: aiResult.reply, provider: aiResult.provider }
      );
      // Keep last 50 messages to avoid unbounded document growth
      if (conversation.messages.length > 50) {
        conversation.messages = conversation.messages.slice(-50);
      }
      await conversation.save();
    }

    res.status(200).json({
      success: true,
      configured: aiResult.configured,
      provider: aiResult.provider,
      reply: aiResult.reply,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chat/history
 */
exports.getChatHistory = async (req, res, next) => {
  try {
    const conversation = await ChatConversation.findOne({ user: req.user._id }).lean();
    res.status(200).json({
      success: true,
      messages: conversation?.messages || [],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/chat/history
 */
exports.clearChatHistory = async (req, res, next) => {
  try {
    await ChatConversation.findOneAndUpdate(
      { user: req.user._id },
      { $set: { messages: [] } },
      { upsert: true }
    );
    res.status(200).json({ success: true, message: 'Conversation cleared.' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/notifications/my
 */
exports.getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const unreadCount = notifications.filter((n) => n.channel === 'in_app' && !n.isRead).length;

    res.status(200).json({ success: true, notifications, unreadCount });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/notifications/:id/read
 */
exports.markNotificationRead = async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true, status: 'read' }
    );
    res.status(200).json({ success: true, message: 'Marked as read.' });
  } catch (error) {
    next(error);
  }
};
