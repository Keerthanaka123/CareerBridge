require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');
const { normalizeIndianPhone } = require('../validators/authValidators');

async function seedAdmin() {
  try {
    await connectDB();
    const name = process.env.ADMIN_SEED_NAME || 'CareerBridge Administrator';
    const email = (process.env.ADMIN_SEED_EMAIL || 'admin@careerbridge.edu').trim().toLowerCase();
    const rawPhone = process.env.ADMIN_SEED_PHONE || '9876543210';
    const phone = normalizeIndianPhone(rawPhone) || '+919876543210';
    const password = process.env.ADMIN_SEED_PASSWORD || 'Admin@12345';

    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        await existing.save({ validateBeforeSave: false });
      }
      console.log(`Admin account already exists: ${email}`);
      process.exit(0);
    }

    await User.create({
      fullName: name,
      email,
      phone,
      password,
      role: 'admin',
      isActive: true,
      acceptedTermsAt: new Date(),
    });

    console.log(`Initial Admin seeded successfully: ${email}`);
    process.exit(0);
  } catch (error) {
    console.error('Admin seed failed:', error.message);
    process.exit(1);
  }
}

seedAdmin();
