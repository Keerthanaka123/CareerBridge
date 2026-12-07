require('dotenv').config();

const isPlaceholder = (val) => {
  if (!val) return true;
  const lower = String(val).toLowerCase();
  return (
    lower.includes('your_') ||
    lower.includes('replace_with') ||
    lower.includes('<username>')
  );
};

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test_jwt_secret_key_for_ci_1234567890' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    isConfigured:
      !isPlaceholder(process.env.RAZORPAY_KEY_ID) &&
      !isPlaceholder(process.env.RAZORPAY_KEY_SECRET),
  },
  ai: {
    provider: process.env.AI_PROVIDER || 'gemini',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    isConfigured: !isPlaceholder(process.env.GEMINI_API_KEY),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '"CareerBridge" <noreply@careerbridge.in>',
    isConfigured:
      !isPlaceholder(process.env.SMTP_HOST) &&
      !isPlaceholder(process.env.SMTP_USER) &&
      !isPlaceholder(process.env.SMTP_PASS),
  },
  sms: {
    provider: (process.env.SMS_PROVIDER || 'twilio').toLowerCase(),
    twilioSid: process.env.TWILIO_ACCOUNT_SID || '',
    twilioToken: process.env.TWILIO_AUTH_TOKEN || '',
    twilioFrom: process.env.TWILIO_PHONE_NUMBER || '',
    msg91Key: process.env.MSG91_AUTH_KEY || '',
    msg91Sender: process.env.MSG91_SENDER_ID || 'CBRDG',
    msg91Template: process.env.MSG91_TEMPLATE_ID || '',
    get isConfigured() {
      if (this.provider === 'msg91') {
        return !isPlaceholder(this.msg91Key) && !isPlaceholder(this.msg91Template);
      }
      return (
        !isPlaceholder(this.twilioSid) &&
        !isPlaceholder(this.twilioToken) &&
        !isPlaceholder(this.twilioFrom)
      );
    },
  },
};

module.exports = config;
