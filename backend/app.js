const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const learningRoutes = require('./routes/learningRoutes');
const practiceRoutes = require('./routes/practiceRoutes');
const puzzleRoutes = require('./routes/puzzleRoutes');
const testRoutes = require('./routes/testRoutes');
const studentRoutes = require('./routes/studentRoutes');
const mentorRoutes = require('./routes/mentorRoutes');
const bookingReviewRoutes = require('./routes/bookingReviewRoutes');
const paymentDonationRoutes = require('./routes/paymentDonationRoutes');
const chatNotificationRoutes = require('./routes/chatNotificationRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'test') {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS policy'));
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Static serving ONLY for uploaded mentor profile images (PDFs are served through authorized download endpoint)
app.use('/uploads/images', express.static(path.join(__dirname, 'uploads', 'images')));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'CareerBridge API',
    tagline: 'Learn. Practise. Assess. Connect. Grow.',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/practice', practiceRoutes);
app.use('/api/puzzles', puzzleRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/mentors', mentorRoutes); // Public mentor discovery aliases (/api/mentors/discover, /api/mentors/public/:id)
app.use('/api', bookingReviewRoutes);
app.use('/api', paymentDonationRoutes);
app.use('/api', chatNotificationRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
