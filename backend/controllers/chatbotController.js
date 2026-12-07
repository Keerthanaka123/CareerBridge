const ChatConversation = require('../models/ChatConversation');
const { generateAssistantReply } = require('../services/aiService');

exports.sendChatMessage = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }

    const userText = String(message).trim().slice(0, 1500);
    let conversation = null;
    let effectiveHistory = Array.isArray(history) ? history : [];

    if (req.user) {
      conversation = await ChatConversation.findOne({ user: req.user._id });
      if (!conversation) {
        conversation = await ChatConversation.create({ user: req.user._id, messages: [] });
      }
      effectiveHistory = conversation.messages;
    }

    const aiResult = await generateAssistantReply({
      userMessage: userText,
      history: effectiveHistory,
    });

    if (conversation) {
      conversation.messages.push({ role: 'user', content: userText });
      conversation.messages.push({ role: 'assistant', content: aiResult.reply });
      await conversation.save();
    }

    return res.status(200).json({
      success: true,
      configured: aiResult.configured,
      reply: aiResult.reply,
      messages: conversation ? conversation.messages : undefined,
    });
  } catch (error) {
    return res.status(502).json({
      success: false,
      message: `CareerBridge Assistant encountered an error: ${error.message}`,
    });
  }
};

exports.getChatHistory = async (req, res, next) => {
  try {
    const conversation = await ChatConversation.findOne({ user: req.user._id });
    return res.status(200).json({
      success: true,
      messages: conversation ? conversation.messages : [],
    });
  } catch (error) {
    return next(error);
  }
};

exports.clearChatHistory = async (req, res, next) => {
  try {
    await ChatConversation.findOneAndUpdate(
      { user: req.user._id },
      { messages: [] }
    );
    return res.status(200).json({
      success: true,
      message: 'Conversation cleared.',
    });
  } catch (error) {
    return next(error);
  }
};
