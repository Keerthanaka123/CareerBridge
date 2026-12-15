/**
 * Configurable SMS service supporting Twilio and MSG91.
 * Returns a transparent preview_mode status when credentials are not configured.
 */

function getSmsConfigStatus() {
  const provider = (process.env.SMS_PROVIDER || 'twilio').toLowerCase();
  if (provider === 'msg91') {
    const configured = Boolean(
      process.env.MSG91_AUTH_KEY &&
        !process.env.MSG91_AUTH_KEY.includes('your_msg91')
    );
    return { provider: 'msg91', configured };
  }
  const configured = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER &&
      !process.env.TWILIO_ACCOUNT_SID.includes('your_twilio')
  );
  return { provider: 'twilio', configured };
}

async function sendSms({ to, message }) {
  if (!to || !message) {
    return {
      success: false,
      status: 'failed',
      provider: 'sms',
      message: 'Recipient phone number and SMS body are required.',
    };
  }

  const { provider, configured } = getSmsConfigStatus();

  if (!configured) {
    return {
      success: false,
      status: 'preview_mode',
      provider: `${provider}-preview`,
      message: `SMS provider (${provider.toUpperCase()}) credentials are not configured. Message logged in development preview mode.`,
      preview: { to, message },
    };
  }

  try {
    if (provider === 'twilio') {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const from = process.env.TWILIO_PHONE_NUMBER;
      const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');

      const body = new URLSearchParams({ To: to, From: from, Body: message });
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        return {
          success: false,
          status: 'failed',
          provider: 'twilio',
          message: data.message || 'Twilio SMS delivery failed.',
        };
      }

      return {
        success: true,
        status: 'sent',
        provider: 'twilio',
        message: `SMS delivered via Twilio (${data.sid})`,
      };
    }

    // MSG91 flow API
    const msg91Res = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: {
        authkey: process.env.MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: process.env.MSG91_TEMPLATE_ID || '',
        recipients: [{ mobiles: to.replace('+', ''), message }],
      }),
    });

    const msg91Data = await msg91Res.json();
    if (!msg91Res.ok) {
      return {
        success: false,
        status: 'failed',
        provider: 'msg91',
        message: msg91Data.message || 'MSG91 SMS delivery failed.',
      };
    }

    return {
      success: true,
      status: 'sent',
      provider: 'msg91',
      message: 'SMS submitted to MSG91 successfully.',
    };
  } catch (error) {
    return {
      success: false,
      status: 'failed',
      provider,
      message: `SMS delivery error: ${error.message}`,
    };
  }
}

module.exports = { sendSms, getSmsConfigStatus };
