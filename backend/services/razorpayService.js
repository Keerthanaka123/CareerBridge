const crypto = require('crypto');
const Razorpay = require('razorpay');
const config = require('../config/env');

let razorpayInstance = null;

function getRazorpayClient() {
  if (!config.razorpay.isConfigured) return null;
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: config.razorpay.keyId,
      key_secret: config.razorpay.keySecret,
    });
  }
  return razorpayInstance;
}

/**
 * Create a genuine Razorpay Order in INR (paise).
 */
async function createOrder({ amountInInr, receipt, notes = {} }) {
  const client = getRazorpayClient();
  if (!client) {
    return {
      configured: false,
      message:
        'Razorpay test credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in backend/.env.',
    };
  }

  const order = await client.orders.create({
    amount: Math.round(amountInInr * 100), // convert INR to paise
    currency: 'INR',
    receipt,
    notes,
  });

  return {
    configured: true,
    order,
    keyId: config.razorpay.keyId,
  };
}

/**
 * Verify Razorpay checkout signature using HMAC SHA256.
 */
function verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!config.razorpay.isConfigured) {
    return false;
  }
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(body)
    .digest('hex');

  return expectedSignature === razorpaySignature;
}

/**
 * Fetch live order/payment status from Razorpay API for verification.
 */
async function fetchRazorpayOrder(orderId) {
  const client = getRazorpayClient();
  if (!client) return null;
  return client.orders.fetch(orderId);
}

/**
 * Attempt to create a genuine Razorpay UPI QR Code (only when Razorpay QR Codes API is enabled on the merchant account).
 * Never generates a fake QR code if unsupported.
 */
async function createUpiQrCode({ amountInInr, name, description, notes = {} }) {
  const client = getRazorpayClient();
  if (!client) {
    return {
      supported: false,
      reason: 'Razorpay credentials are not configured.',
    };
  }

  try {
    if (client.qrCode && typeof client.qrCode.create === 'function') {
      const qr = await client.qrCode.create({
        type: 'upi_qr',
        name: name || 'CareerBridge Payment',
        usage: 'single_use',
        fixed_amount: true,
        payment_amount: Math.round(amountInInr * 100),
        description: description || 'CareerBridge Order Payment',
        notes,
      });
      return {
        supported: true,
        qr,
      };
    }
    return {
      supported: false,
      reason: 'Razorpay QR Code API is not enabled for this test configuration. Use Razorpay Checkout methods (UPI/Card/Netbanking) instead.',
    };
  } catch (error) {
    return {
      supported: false,
      reason:
        error?.error?.description ||
        error.message ||
        'QR payment flow is unavailable on this Razorpay test account. Use Razorpay Checkout instead.',
    };
  }
}

module.exports = {
  createOrder,
  verifyPaymentSignature,
  fetchRazorpayOrder,
  createUpiQrCode,
};
