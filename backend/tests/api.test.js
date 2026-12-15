const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_careerbridge_jwt_secret_key_for_verification_12345';
process.env.RAZORPAY_KEY_ID = 'rzp_test_verify_key';
process.env.RAZORPAY_KEY_SECRET = 'verify_razorpay_secret_key';

const app = require('../app');
const { seedDatabase } = require('../utils/seedData');
const MentorProfile = require('../models/MentorProfile');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Module = require('../models/Module');
const Resource = require('../models/Resource');
const Test = require('../models/Test');
const Puzzle = require('../models/Puzzle');

let mongoServer;
let studentToken;
let mentorToken;
let adminToken;

describe('CareerBridge Full-Stack API & Database Integration Suite', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await seedDatabase({ skipConnect: true });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('GET /api/health returns healthy service status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'CareerBridge API');
  });

  it('POST /api/auth/register enforces strict validation (Indian phone, password, role, terms)', async () => {
    // Reject admin role in public registration
    const adminAttempt = await request(app).post('/api/auth/register').send({
      fullName: 'Hacker User',
      email: 'hacker@example.com',
      phone: '9876543210',
      password: 'Password@1',
      confirmPassword: 'Password@1',
      role: 'admin',
      acceptedTerms: true,
    });
    assert.equal(adminAttempt.status, 400);

    // Reject repeated phone digits
    const badPhone = await request(app).post('/api/auth/register').send({
      fullName: 'Valid Name',
      email: 'validphone@example.com',
      phone: '9999999999',
      password: 'Password@1',
      confirmPassword: 'Password@1',
      role: 'student',
      acceptedTerms: true,
    });
    assert.equal(badPhone.status, 400);

    // Valid student registration succeeds and does NOT issue JWT auto-login token
    const validReg = await request(app).post('/api/auth/register').send({
      fullName: 'Kiran Kumar',
      email: 'kiran@example.com',
      phone: '+91 9845123456',
      password: 'Password@1',
      confirmPassword: 'Password@1',
      role: 'student',
      acceptedTerms: true,
    });
    assert.equal(validReg.status, 201);
    assert.equal(validReg.body.token, undefined);

    // Duplicate email message
    const dupReg = await request(app).post('/api/auth/register').send({
      fullName: 'Kiran Kumar',
      email: 'kiran@example.com',
      phone: '9845123456',
      password: 'Password@1',
      confirmPassword: 'Password@1',
      role: 'student',
      acceptedTerms: true,
    });
    assert.equal(dupReg.status, 409);
    assert.equal(dupReg.body.message, 'This email is already registered. Please log in.');
  });

  it('POST /api/auth/login enforces unregistered email, wrong password, and role login', async () => {
    const notFound = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password@1',
    });
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.message, 'Account not found. Please sign up first.');

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.com',
      password: 'WrongPassword@1',
    });
    assert.equal(wrongPwd.status, 401);
    assert.equal(wrongPwd.body.message, 'Incorrect email or password.');

    const studentLogin = await request(app).post('/api/auth/login').send({
      email: 'aarav@careerbridge.edu',
      password: 'Student@123',
    });
    assert.equal(studentLogin.status, 200);
    studentToken = studentLogin.body.token;

    const mentorLogin = await request(app).post('/api/auth/login').send({
      email: 'ananya.mentor@careerbridge.edu',
      password: 'Mentor@123',
    });
    assert.equal(mentorLogin.status, 200);
    mentorToken = mentorLogin.body.token;

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@careerbridge.edu',
      password: 'Admin@12345',
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;
  });

  it('Enforces role-based authorization across student, mentor, and admin routes', async () => {
    const studentToAdmin = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentToAdmin.status, 403);

    const mentorToStudent = await request(app)
      .get('/api/student/dashboard')
      .set('Authorization', `Bearer ${mentorToken}`);
    assert.equal(mentorToStudent.status, 403);

    const adminOk = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminOk.status, 200);
    assert.ok(adminOk.body.stats.totalStudents >= 2);
  });

  it('Learning Academy serves modules and downloads real PDF files', async () => {
    const mods = await request(app).get('/api/learning/modules');
    assert.equal(mods.status, 200);
    assert.ok(mods.body.modules.length >= 8);

    const resource = await Resource.findOne();
    const dl = await request(app)
      .get(`/api/learning/resources/${resource._id}/download`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(dl.status, 200);
    assert.equal(dl.headers['content-type'], 'application/pdf');
  });

  it('Practice Zone hides correct answers before submit and grades server-side', async () => {
    const start = await request(app)
      .post('/api/practice/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ mode: 'random', limit: 3 });
    assert.equal(start.status, 200);
    assert.equal(start.body.questions[0].correctOptionIndex, undefined);

    const submit = await request(app)
      .post('/api/practice/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        topic: 'Random Drill',
        answers: start.body.questions.map((q) => ({ questionId: q._id, selectedOptionIndex: 0 })),
        timeTakenSeconds: 45,
      });
    assert.equal(submit.status, 201);
    assert.equal(typeof submit.body.attempt.scorePercent, 'number');
  });

  it('Puzzle Zone validates answers server-side without leaking solution', async () => {
    const list = await request(app)
      .get('/api/puzzles')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(list.status, 200);
    const primePuzzle = list.body.puzzles.find((p) => p.title === 'The Missing Prime Leap');
    assert.equal(primePuzzle.answer, undefined);

    const solve = await request(app)
      .post(`/api/puzzles/${primePuzzle._id}/solve`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answer: '56' });
    assert.equal(solve.status, 200);
    assert.equal(solve.body.isCorrect, true);
  });

  it('Mock Tests grade submissions server-side with topic breakdown', async () => {
    const freeTest = await Test.findOne({ isPremium: false });
    const start = await request(app)
      .post(`/api/tests/${freeTest._id}/start`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(start.status, 201);

    const submit = await request(app)
      .post(`/api/tests/attempts/${start.body.attemptId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: start.body.test.questions.map((q) => ({
          questionId: q._id,
          selectedOptionIndex: 1,
          markedForReview: false,
        })),
      });
    assert.equal(submit.status, 200);
    assert.ok(Array.isArray(submit.body.attempt.topicBreakdown));
  });

  it('Prevents double-booking and restricts verified reviews to completed bookings once', async () => {
    const mentorProfile = await MentorProfile.findOne({ approvalStatus: 'approved' });
    const freeService = mentorProfile.services.find((s) => s.price === 0);
    const openSlot = mentorProfile.availableSlots.find((s) => !s.isBooked);

    const booking1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        mentorProfileId: mentorProfile._id,
        serviceId: freeService._id,
        slotId: openSlot._id,
        notes: 'Resume check',
      });
    assert.equal(booking1.status, 201);

    // Second booking on the exact same slot must fail with 409 Conflict
    const booking2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        mentorProfileId: mentorProfile._id,
        serviceId: freeService._id,
        slotId: openSlot._id,
      });
    assert.equal(booking2.status, 409);

    // Review before completion is rejected
    const earlyReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        bookingId: booking1.body.booking._id,
        rating: 5,
        comment: 'Trying early review',
      });
    assert.equal(earlyReview.status, 400);

    // Mentor confirms & completes session
    await request(app)
      .put(`/api/mentor/bookings/${booking1.body.booking._id}/status`)
      .set('Authorization', `Bearer ${mentorToken}`)
      .send({ status: 'confirmed' });
    await request(app)
      .put(`/api/mentor/bookings/${booking1.body.booking._id}/status`)
      .set('Authorization', `Bearer ${mentorToken}`)
      .send({ status: 'completed' });

    const validReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        bookingId: booking1.body.booking._id,
        rating: 5,
        comment: 'Great structured feedback during our session!',
      });
    assert.equal(validReview.status, 201);

    // Duplicate review for same booking blocked
    const dupReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        bookingId: booking1.body.booking._id,
        rating: 4,
        comment: 'Duplicate attempt',
      });
    assert.equal(dupReview.status, 409);
  });

  it('Verifies Razorpay HMAC-SHA256 signature and rejects tampered signatures', async () => {
    const order = await Payment.create({
      paymentType: 'premium_pass',
      description: 'Test Pass',
      amount: 499,
      totalAmount: 499,
      razorpayOrderId: 'order_test_hmac_001',
      receiptNumber: 'CB-TEST-HMAC-001',
      status: 'created',
    });

    const badVerify = await request(app).post('/api/payments/verify').send({
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: 'pay_test_001',
      razorpaySignature: 'invalid_signature',
    });
    assert.equal(badVerify.status, 400);

    // Reset order back to created for valid signature test
    order.status = 'created';
    await order.save();

    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${order.razorpayOrderId}|pay_test_002`)
      .digest('hex');

    const goodVerify = await request(app).post('/api/payments/verify').send({
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: 'pay_test_002',
      razorpaySignature: validSig,
    });
    assert.equal(goodVerify.status, 200);
    assert.equal(goodVerify.body.payment.status, 'paid');
  });

  it('AI Chatbot responds transparently and saves history for logged-in users', async () => {
    const chatRes = await request(app)
      .post('/api/chat/ask')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ message: 'How should I prepare for DSA interviews?' });
    assert.equal(chatRes.status, 200);
    assert.ok(chatRes.body.reply.length > 10);

    const histRes = await request(app)
      .get('/api/chat/history')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(histRes.status, 200);
    assert.ok(histRes.body.messages.length >= 2);
  });
});
