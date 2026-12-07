const nodemailer = require('nodemailer');
const config = require('../config/env');
const Notification = require('../models/Notification');

let transporter = null;

function getTransporter() {
  if (!config.smtp.isConfigured) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
}

/**
 * Send an email notification using Nodemailer SMTP.
 * If SMTP is not configured, records a transparent dev_preview notification
 * instead of pretending a real email was delivered.
 */
async function sendEmail({ userId, to, subject, html, text, category = 'account', isPromotional = false, userPreferences = null }) {
  if (isPromotional && userPreferences && !userPreferences.promotionalConsent) {
    return {
      sent: false,
      status: 'skipped',
      warning: 'User has not opted in to promotional communications.',
    };
  }

  if (userPreferences && userPreferences.emailNotifications === false && category !== 'password_reset') {
    return {
      sent: false,
      status: 'skipped',
      warning: 'User has disabled email notifications.',
    };
  }

  if (!to) {
    return { sent: false, status: 'failed', warning: 'No recipient email address provided.' };
  }

  const mailTransporter = getTransporter();
  if (!mailTransporter) {
    const previewMsg = `[DEV PREVIEW - SMTP NOT CONFIGURED] To: ${to} | Subject: ${subject} | Body: ${text || subject}`;
    await Notification.create({
      user: userId || undefined,
      channel: 'email',
      category,
      title: subject,
      message: previewMsg,
      recipientAddress: to,
      status: 'dev_preview',
      providerResponse: 'SMTP credentials are not configured in backend .env',
      isRead: false,
    });
    return {
      sent: false,
      status: 'dev_preview',
      warning: 'SMTP is not configured. Recorded a development-mode preview instead of sending a real email.',
      preview: previewMsg,
    };
  }

  try {
    const info = await mailTransporter.sendMail({
      from: config.smtp.from,
      to,
      subject,
      text: text || subject,
      html: html || `<p>${text || subject}</p>`,
    });

    await Notification.create({
      user: userId || undefined,
      channel: 'email',
      category,
      title: subject,
      message: text || subject,
      recipientAddress: to,
      status: 'sent',
      providerResponse: info.messageId || 'Email dispatched via SMTP',
      isRead: false,
    });

    return { sent: true, status: 'sent', messageId: info.messageId };
  } catch (error) {
    await Notification.create({
      user: userId || undefined,
      channel: 'email',
      category,
      title: subject,
      message: text || subject,
      recipientAddress: to,
      status: 'failed',
      providerResponse: error.message,
      isRead: false,
    });
    return { sent: false, status: 'failed', warning: error.message };
  }
}

/**
 * Send an SMS notification via Twilio or MSG91.
 * Records a dev_preview entry if SMS provider credentials are missing.
 */
async function sendSMS({ userId, to, message, category = 'account', isPromotional = false, userPreferences = null }) {
  if (isPromotional && userPreferences && !userPreferences.promotionalConsent) {
    return {
      sent: false,
      status: 'skipped',
      warning: 'User has not opted in to promotional SMS messages.',
    };
  }

  if (userPreferences && userPreferences.smsNotifications === false) {
    return {
      sent: false,
      status: 'skipped',
      warning: 'User has disabled SMS notifications.',
    };
  }

  if (!to) {
    return { sent: false, status: 'failed', warning: 'No recipient phone number provided.' };
  }

  if (!config.sms.isConfigured) {
    const previewMsg = `[DEV PREVIEW - SMS NOT CONFIGURED] To: ${to} | Message: ${message}`;
    await Notification.create({
      user: userId || undefined,
      channel: 'sms',
      category,
      title: `SMS (${category})`,
      message: previewMsg,
      recipientAddress: to,
      status: 'dev_preview',
      providerResponse: `${config.sms.provider.toUpperCase()} credentials are not configured in backend .env`,
      isRead: false,
    });
    return {
      sent: false,
      status: 'dev_preview',
      warning: `SMS provider (${config.sms.provider}) is not configured. Recorded a development-mode preview.`,
      preview: previewMsg,
    };
  }

  try {
    let providerResponse = '';

    if (config.sms.provider === 'msg91') {
      const res = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          authkey: config.sms.msg91Key,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          template_id: config.sms.msg91Template,
          sender: config.sms.msg91Sender,
          short_url: '0',
          mobiles: to.replace('+', ''),
          var1: message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'MSG91 delivery failed');
      providerResponse = JSON.stringify(data);
    } else {
      // Twilio REST API without requiring extra heavy SDK
      const authHeader = Buffer.from(`${config.sms.twilioSid}:${config.sms.twilioToken}`).toString('base64');
      const params = new URLSearchParams({
        To: to,
        From: config.sms.twilioFrom,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${config.sms.twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Twilio delivery failed');
      providerResponse = data.sid || 'Sent via Twilio';
    }

    await Notification.create({
      user: userId || undefined,
      channel: 'sms',
      category,
      title: `SMS (${category})`,
      message,
      recipientAddress: to,
      status: 'sent',
      providerResponse,
      isRead: false,
    });

    return { sent: true, status: 'sent', providerResponse };
  } catch (error) {
    await Notification.create({
      user: userId || undefined,
      channel: 'sms',
      category,
      title: `SMS (${category})`,
      message,
      recipientAddress: to,
      status: 'failed',
      providerResponse: error.message,
      isRead: false,
    });
    return { sent: false, status: 'failed', warning: error.message };
  }
}

/**
 * Create an in-app notification record.
 */
async function createInAppNotification({ userId, category = 'account', title, message }) {
  return Notification.create({
    user: userId,
    channel: 'in_app',
    category,
    title,
    message,
    status: 'unread',
    isRead: false,
  });
}

module.exports = {
  sendEmail,
  sendSMS,
  createInAppNotification,
};
