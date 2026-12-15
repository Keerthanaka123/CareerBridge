const nodemailer = require('nodemailer');

function isSmtpConfigured() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  return Boolean(
    SMTP_HOST &&
      SMTP_USER &&
      SMTP_PASS &&
      !SMTP_USER.includes('your_email') &&
      !SMTP_PASS.includes('your_app_password')
  );
}

/**
 * Send transactional or announcement email using Nodemailer SMTP.
 * When SMTP credentials are not configured, returns a transparent preview_mode result
 * instead of pretending a real email was delivered.
 */
async function sendEmail({ to, subject, html, text }) {
  if (!to || !subject) {
    return {
      success: false,
      status: 'failed',
      provider: 'nodemailer',
      message: 'Recipient email and subject are required.',
    };
  }

  if (!isSmtpConfigured()) {
    return {
      success: false,
      status: 'preview_mode',
      provider: 'nodemailer-preview',
      message: 'SMTP credentials are not configured. Email logged in development preview mode.',
      preview: { to, subject, text: text || html },
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text: text || undefined,
      html: html || undefined,
    });

    return {
      success: true,
      status: 'sent',
      provider: 'nodemailer-smtp',
      message: `Email sent (${info.messageId})`,
      messageId: info.messageId,
    };
  } catch (error) {
    return {
      success: false,
      status: 'failed',
      provider: 'nodemailer-smtp',
      message: `Email delivery failed: ${error.message}`,
    };
  }
}

module.exports = { sendEmail, isSmtpConfigured };
