const Notification = require('../models/Notification');
const { sendEmail } = require('./emailService');
const { sendSms } = require('./smsService');

/**
 * Dispatch a multi-channel notification (in_app + optional email + optional sms)
 * respecting the user's notification preferences and recording transparent delivery logs.
 */
async function dispatchNotification({
  user = null,
  email = '',
  phone = '',
  eventType,
  subject,
  message,
  html = '',
  sendEmailChannel = true,
  sendSmsChannel = false,
  isPromotional = false,
}) {
  const results = [];

  // 1. Always create an in-app notification for logged-in users
  if (user?._id) {
    const inApp = await Notification.create({
      user: user._id,
      channel: 'in_app',
      eventType,
      subject,
      message,
      status: 'unread',
      provider: 'careerbridge-inapp',
      isRead: false,
    });
    results.push({ channel: 'in_app', status: 'unread', id: inApp._id });
  }

  // Respect user preferences for promotional or transactional communications
  const prefs = user?.notificationPreferences || {
    emailTransactional: true,
    smsTransactional: true,
    promotionalOptIn: false,
  };

  if (isPromotional && !prefs.promotionalOptIn) {
    return results;
  }

  const targetEmail = email || user?.email;
  if (sendEmailChannel && targetEmail && (isPromotional || prefs.emailTransactional)) {
    const emailRes = await sendEmail({
      to: targetEmail,
      subject,
      text: message,
      html: html || `<div style="font-family:sans-serif;padding:20px;color:#1e293b;"><h2 style="color:#0B1D3A;">CareerBridge</h2><p>${message}</p><hr/><small>Learn. Practise. Assess. Connect. Grow.</small></div>`,
    });

    await Notification.create({
      user: user?._id || undefined,
      recipientContact: targetEmail,
      channel: 'email',
      eventType,
      subject,
      message,
      status: emailRes.status,
      provider: emailRes.provider,
      providerResponse: emailRes.message,
      isRead: true,
    });

    results.push({ channel: 'email', ...emailRes });
  }

  const targetPhone = phone || user?.phone;
  if (sendSmsChannel && targetPhone && (isPromotional || prefs.smsTransactional)) {
    const smsRes = await sendSms({
      to: targetPhone,
      message,
    });

    await Notification.create({
      user: user?._id || undefined,
      recipientContact: targetPhone,
      channel: 'sms',
      eventType,
      subject,
      message,
      status: smsRes.status,
      provider: smsRes.provider,
      providerResponse: smsRes.message,
      isRead: true,
    });

    results.push({ channel: 'sms', ...smsRes });
  }

  return results;
}

module.exports = { dispatchNotification };
