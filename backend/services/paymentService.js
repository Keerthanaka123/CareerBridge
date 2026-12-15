const crypto = require('crypto');
const Razorpay = require('razorpay');

function isRazorpayConfigured() {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  return Boolean(
    keyId &&
      keySecret &&
      !keyId.includes('your_key_id') &&
      !keySecret.includes('your_razorpay_key_secret')
  );
}

function getRazorpayInstance() {
  if (!isRazorpayConfigured()) {
    return null;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

/**
 * Create a genuine Razorpay Order via server-side SDK.
 */
async function createRazorpayOrder({ amountInInr, receiptNumber, notes = {} }) {
  const instance = getRazorpayInstance();
  if (!instance) {
    return {
      configured: false,
      message:
        'Razorpay test credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in backend .env.',
    };
  }

  const order = await instance.orders.create({
    amount: Math.round(amountInInr * 100), // Razorpay expects paise
    currency: 'INR',
    receipt: receiptNumber,
    notes,
  });

  return {
    configured: true,
    order,
    keyId: process.env.RAZORPAY_KEY_ID,
  };
}

/**
 * Attempt to create a genuine Razorpay UPI QR Code linked to the payment.
 * If Razorpay QR Codes are not enabled or credentials are missing, returns qrAvailable: false.
 */
async function createRazorpayQrCode({ amountInInr, receiptNumber, description, userId }) {
  const instance = getRazorpayInstance();
  if (!instance) {
    return {
      qrAvailable: false,
      message: 'Razorpay credentials are not configured. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable live UPI QR generation.',
    };
  }

  try {
    const closeBy = Math.floor(Date.now() / 1000) + 15 * 60; // 15 minutes validity
    const qr = await instance.qrCode.create({
      type: 'upi_qr',
      name: `CareerBridge ${receiptNumber}`,
      usage: 'single_use',
      fixed_amount: true,
      payment_amount: Math.round(amountInInr * 100),
      description: description.slice(0, 250),
      close_by: closeBy,
      notes: {
        receiptNumber,
        userId: String(userId || 'guest'),
      },
    });

    return {
      qrAvailable: true,
      qrCodeId: qr.id,
      qrImageUrl: qr.image_url,
      expiresAt: new Date(closeBy * 1000),
      status: qr.status,
    };
  } catch (error) {
    return {
      qrAvailable: false,
      message:
        error?.error?.description ||
        'Razorpay QR Code API is not enabled on this test merchant account. Please use Razorpay Checkout methods instead.',
    };
  }
}

/**
 * Fetch authentic QR code payment status from Razorpay.
 */
async function fetchRazorpayQrStatus(qrCodeId) {
  const instance = getRazorpayInstance();
  if (!instance) {
    return { configured: false, message: 'Razorpay is not configured.' };
  }
  const qr = await instance.qrCode.fetch(qrCodeId);
  const payments = await instance.qrCode.fetchAllPayments(qrCodeId);
  return { configured: true, qr, payments: payments?.items || [] };
}

/**
 * Verify Razorpay Checkout payment signature using HMAC-SHA256.
 */
function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!isRazorpayConfigured()) {
    return false;
  }
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(String(razorpaySignature || ''), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

module.exports = {
  isRazorpayConfigured,
  createRazorpayOrder,
  createRazorpayQrCode,
  fetchRazorpayQrStatus,
  verifyRazorpaySignature,
};
