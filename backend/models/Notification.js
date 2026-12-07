const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    channel: {
      type: String,
      enum: ['in_app', 'email', 'sms'],
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        'registration',
        'account',
        'password_reset',
        'booking',
        'payment',
        'donation',
        'announcement',
        'reminder',
      ],
      default: 'account',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
    },
    recipientAddress: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['sent', 'failed', 'dev_preview', 'unread', 'read'],
      default: 'unread',
      index: true,
    },
    providerResponse: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
