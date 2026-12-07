process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_careerbridge_suite_12345';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const connectDB = require('../config/db');
const { seedSampleData } = require('../utils/seedData');
const User = require('../models/User');
const Module = require('../models/Module');
const Resource = require('../models/Resource');
const Puzzle = require('../models/Puzzle');
const Test = require('../models/Test');
const MentorProfile = require('../models/MentorProfile');

let mongoServer;
let studentToken;
let mentorToken;
let adminToken;
let approvedMentorProfile;
let freeBookingId;

describe('CareerBridge End-to-End API Integration Suite', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
    await seedSampleData(true);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  describe('1. Authentication, Validation & RBAC', () => {
    it('rejects invalid phone numbers and weak passwords during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        fullName: '12345',
        email: 'bad@example.com',
        phone: '9999999999',
        password: 'weak',
        confirmPassword: 'weak',
        role: 'student',
        termsAccepted: true,
      });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('rejects public admin registration attempts', async () => {
      const res = await request(app).post('/api/auth/register').send({
        fullName: 'Hacker Admin',
        email: 'hacker@example.com',
        phone: '9876501111',
        password: 'Strong@123',
        confirmPassword: 'Strong@123',
        role: 'admin',
        termsAccepted: true,
      });
      assert.equal(res.status, 400);
    });

    it('registers a valid student without auto-logging in and blocks duplicate email', async () => {
      const res = await request(app).post('/api/auth/register').send({
        fullName: 'Keerthi Rao',
        email: 'Keerthi.Rao@Example.com',
        phone: '+919845012345',
        password: 'Password@123',
        confirmPassword: 'Password@123',
        role: 'student',
        termsAccepted: true,
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.token, undefined); // Must redirect to login, not auto-login
      assert.equal(res.body.user.email, 'keerthi.rao@example.com');

      const dup = await request(app).post('/api/auth/register').send({
        fullName: 'Keerthi Rao',
        email: 'keerthi.rao@example.com',
        phone: '+919845012345',
        password: 'Password@123',
        confirmPassword: 'Password@123',
        role: 'student',
        termsAccepted: true,
      });
      assert.equal(dup.status, 409);
      assert.equal(dup.body.message, 'This email is already registered. Please log in.');
    });

    it('returns exact messages for unregistered email and wrong password, then logs in', async () => {
      const notFound = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password@123',
      });
      assert.equal(notFound.status, 404);
      assert.equal(notFound.body.message, 'Account not found. Please sign up first.');

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'keerthi.rao@example.com',
        password: 'WrongPassword@1',
      });
      assert.equal(wrongPass.status, 401);
      assert.equal(wrongPass.body.message, 'Incorrect email or password.');

      const studentLogin = await request(app).post('/api/auth/login').send({
        email: 'keerthi.rao@example.com',
        password: 'Password@123',
      });
      assert.equal(studentLogin.status, 200);
      assert.ok(studentLogin.body.token);
      studentToken = studentLogin.body.token;

      const adminLogin = await request(app).post('/api/auth/login').send({
        email: 'admin@careerbridge.in',
        password: process.env.ADMIN_PASSWORD || 'Admin@12345',
      });
      assert.equal(adminLogin.status, 200);
      adminToken = adminLogin.body.token;

      const mentorLogin = await request(app).post('/api/auth/login').send({
        email: 'priya.mentor@careerbridge.in',
        password: 'Mentor@123',
      });
      assert.equal(mentorLogin.status, 200);
      mentorToken = mentorLogin.body.token;
    });

    it('enforces RBAC: blocks student from accessing admin or mentor routes', async () => {
      const adminRes = await request(app)
        .get('/api/admin/overview')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(adminRes.status, 403);

      const mentorRes = await request(app)
        .get('/api/mentors/dashboard')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(mentorRes.status, 403);
    });
  });

  describe('2. Learning Academy, PDFs, Practice, Puzzles & Mock Tests', () => {
    it('loads modules, marks a lesson complete, and downloads a real PDF', async () => {
      const mod = await Module.findOne({ isPremium: false });
      assert.ok(mod);

      const details = await request(app)
        .get(`/api/academy/modules/${mod._id}`)
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(details.status, 200);
      assert.ok(details.body.lessons.length > 0);

      const lessonId = details.body.lessons[0]._id;
      const completeRes = await request(app)
        .post(`/api/academy/modules/${mod._id}/lessons/${lessonId}/complete`)
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(completeRes.status, 200);
      assert.ok(completeRes.body.progress.completionPercentage > 0);

      const resource = await Resource.findOne({ module: mod._id });
      assert.ok(resource);
      const pdfRes = await request(app)
        .get(`/api/academy/resources/${resource._id}/download`)
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(pdfRes.status, 200);
      assert.match(pdfRes.headers['content-type'], /application\/pdf/);
    });

    it('starts practice quiz without exposing answers, then grades server-side on submit', async () => {
      const startRes = await request(app)
        .get('/api/practice/session/start?mode=random_practice&limit=3')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(startRes.status, 200);
      const questions = startRes.body.session.questions;
      assert.ok(questions.length > 0);
      assert.equal(questions[0].correctOptionIndex, undefined);
      assert.equal(questions[0].explanation, undefined);

      const submitRes = await request(app)
        .post('/api/practice/session/submit')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          mode: 'random_practice',
          topic: 'Mixed',
          answers: questions.map((q) => ({ questionId: q._id, selectedOptionIndex: 1 })),
          timeTakenSeconds: 45,
        });
      assert.equal(submitRes.status, 201);
      assert.equal(submitRes.body.attempt.totalQuestions, questions.length);
    });

    it('validates puzzle answers server-side and awards points', async () => {
      const dailyRes = await request(app)
        .get('/api/puzzles/daily')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(dailyRes.status, 200);
      assert.equal(dailyRes.body.puzzle.answer, undefined);

      const puzzleDoc = await Puzzle.findById(dailyRes.body.puzzle._id);
      const solveRes = await request(app)
        .post(`/api/puzzles/${puzzleDoc._id}/submit`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ answer: puzzleDoc.answer });
      assert.equal(solveRes.status, 200);
      assert.equal(solveRes.body.isCorrect, true);
      assert.equal(solveRes.body.pointsAwarded, puzzleDoc.points);
    });

    it('runs a timed mock test and computes server-side score and topic breakdown', async () => {
      const freeTest = await Test.findOne({ isPremium: false });
      const startRes = await request(app)
        .post(`/api/tests/${freeTest._id}/start`)
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(startRes.status, 201);
      assert.equal(startRes.body.test.questions[0].correctOptionIndex, undefined);

      const submitRes = await request(app)
        .post('/api/tests/submit')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          attemptId: startRes.body.attemptId,
          answers: startRes.body.test.questions.map((q) => ({
            questionId: q._id,
            selectedOptionIndex: 1,
          })),
        });
      assert.equal(submitRes.status, 200);
      assert.ok(Array.isArray(submitRes.body.attempt.topicBreakdown));
    });
  });

  describe('3. Mentorship Booking, Double-Booking Prevention & Verified Reviews', () => {
    it('prevents double booking of the same slot and enforces completed-booking reviews', async () => {
      const mentorsRes = await request(app).get('/api/mentors');
      assert.equal(mentorsRes.status, 200);
      approvedMentorProfile = mentorsRes.body.mentors[0];
      const freeService = approvedMentorProfile.services.find((s) => s.price === 0);
      assert.ok(freeService);

      const date = '2027-01-15';
      const timeSlot = 'Mon 18:00-19:00';

      const book1 = await request(app)
        .post('/api/mentors/bookings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          mentorProfileId: approvedMentorProfile._id,
          serviceId: freeService._id,
          date,
          timeSlot,
        });
      assert.equal(book1.status, 201);
      freeBookingId = book1.body.booking._id;

      // Attempt double booking on same slot
      const book2 = await request(app)
        .post('/api/mentors/bookings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          mentorProfileId: approvedMentorProfile._id,
          serviceId: freeService._id,
          date,
          timeSlot,
        });
      assert.equal(book2.status, 409);

      // Cannot review before completion
      const earlyRev = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ bookingId: freeBookingId, rating: 5, comment: 'Great!' });
      assert.equal(earlyRev.status, 400);

      // Mentor confirms and completes booking
      await request(app)
        .patch(`/api/mentors/bookings/${freeBookingId}/status`)
        .set('Authorization', `Bearer ${mentorToken}`)
        .send({ status: 'confirmed', meetingLink: 'https://meet.example.com/abc' });

      await request(app)
        .patch(`/api/mentors/bookings/${freeBookingId}/status`)
        .set('Authorization', `Bearer ${mentorToken}`)
        .send({ status: 'completed' });

      // Student submits verified review; duplicate review blocked
      const revRes = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ bookingId: freeBookingId, rating: 5, comment: 'Very helpful roadmap!' });
      assert.equal(revRes.status, 201);

      const dupRev = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ bookingId: freeBookingId, rating: 4, comment: 'Duplicate' });
      assert.equal(dupRev.status, 409);
    });
  });

  describe('4. Student Analytics, Chatbot, Admin Overview & Payment Setup Guard', () => {
    it('computes real student dashboard and performance analytics', async () => {
      const dash = await request(app)
        .get('/api/student/dashboard')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(dash.status, 200);
      assert.ok(dash.body.stats.quizzesAttempted >= 1);

      const perf = await request(app)
        .get('/api/student/performance')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(perf.status, 200);
      assert.ok(perf.body.summary.testsAttempted >= 1);
    });

    it('returns honest setup notice from chatbot when GEMINI_API_KEY is not configured', async () => {
      const chatRes = await request(app)
        .post('/api/chatbot/message')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ message: 'How do I prepare for DSA?' });
      assert.equal(chatRes.status, 200);
      assert.equal(chatRes.body.configured, false);
      assert.match(chatRes.body.reply, /GEMINI_API_KEY/i);
    });

    it('returns 503 setup warning for Razorpay when test keys are not configured', async () => {
      const payRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ purpose: 'donation', customAmount: 250 });
      assert.equal(payRes.status, 503);
      assert.equal(payRes.body.razorpayConfigured, false);
    });

    it('returns admin overview and analytics reports', async () => {
      const ov = await request(app)
        .get('/api/admin/overview')
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(ov.status, 200);
      assert.ok(ov.body.overview.totalStudents >= 1);

      const rep = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(rep.status, 200);
    });
  });
});
