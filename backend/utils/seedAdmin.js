require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { normalizeIndianPhone } = require('../utils/phoneUtils');

/**
 * Secure Admin Seeding Script.
 * Usage: npm run seed:admin
 */
const seedAdmin = async () => {
  try {
    await connectDB();

    const adminName = process.env.ADMIN_NAME || 'CareerBridge Admin';
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@careerbridge.in').trim().toLowerCase();
    const adminPhone = normalizeIndianPhone(process.env.ADMIN_PHONE || '9876501234') || '+919876501234';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';

    const existing = await User.findOne({ email: adminEmail });
    if (existing) {
      console.log(`Admin account already exists: ${adminEmail}`);
      await mongoose.disconnect();
      return;
    }

    await User.create({
      fullName: adminName,
      email: adminEmail,
      phone: adminPhone,
      password: adminPassword,
      role: 'admin',
      termsAccepted: true,
      isActive: true,
    });

    console.log(`Secure Admin created successfully!`);
    console.log(`Email: ${adminEmail}`);
    console.log('Please change the default password after your first login.');
    await mongoose.disconnect();
  } catch (error) {
    console.error('Admin seeding failed:', error.message);
    process.exit(1);
  }
};

seedAdmin();
