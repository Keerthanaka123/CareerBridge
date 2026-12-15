# CareerBridge

**Tagline:** *"Learn. Practise. Assess. Connect. Grow."*

CareerBridge is a full-stack MERN (MongoDB, Express.js, React, Node.js) integrated learning, career development, assessment, and mentorship platform built to help students prepare for campus placements and employment opportunities.

---

## Key Features

- **Role-Based Portals & Strict Auth**: Student, Mentor, and Admin/Owner portals protected with JWT authentication, bcrypt password hashing, strict Indian mobile & password strength validation (frontend + backend), and secure admin seeding.
- **Learning Academy**: 8 career tracks (Aptitude, Programming, DSA, Logical Reasoning, Technical Interview Prep, HR Interview Prep, Communication Skills, Resume & Career Prep) with detailed lessons, worked examples, formulas, completion tracking, and **real PDF study guide uploads & downloads**.
- **Practice Zone & Puzzle Zone**: Topic-wise & random MCQs with server-side answer validation (no answers leaked pre-submit), instant explanations, attempt history, and interactive puzzles across 5 categories with daily challenges & hints.
- **Timed Mock Tests**: Placement-style exam runner with countdown timer, question navigator, mark-for-review, automatic submission on expiry, server-side grading, topic-wise breakdowns, and improvement suggestions.
- **Performance Analytics**: Real database-driven charts and strong/weak topic diagnostics using Recharts.
- **Mentor Discovery, Bookings & Verified Reviews**: Admin-approved mentor listings with filters, atomic slot reservation preventing double bookings, mentor session management, and verified reviews restricted to completed bookings.
- **Payments & Donations**: Razorpay Test Mode server-side order creation, HMAC-SHA256 signature verification, genuine Razorpay UPI QR support (with fallback when unavailable), and transparent student sponsorship donations.
- **Email, SMS & AI Chatbot**: Nodemailer SMTP & Twilio/MSG91 SMS services (with honest development preview mode when credentials are unconfigured) plus a floating **CareerBridge Assistant** chatbot powered by Gemini API.

---

## Project Folder Structure

```
CareerBridge/
├── frontend/          # React + Vite + Tailwind CSS + Recharts
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── backend/           # Node.js + Express + Mongoose + JWT + Razorpay + PDFKit
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/        # 20 Mongoose schemas
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── uploads/
│   ├── utils/
│   ├── validators/
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Installation & Setup Instructions

### 1. Prerequisites
- Node.js 18+ (tested on Node v24)
- MongoDB Atlas connection string (or local MongoDB server)

### 2. Backend Setup
```bash
cd D:\CareerBridge\backend
npm install
copy .env.example .env
```
Edit `backend/.env` and configure at minimum:
- `MONGO_URI` (your MongoDB Atlas URI)
- `JWT_SECRET` (a strong random secret)
- Optional integrations: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `GEMINI_API_KEY`, `SMTP_*`, `TWILIO_*` / `MSG91_*`

### 3. Seed Initial Admin & Sample Data
```bash
cd D:\CareerBridge\backend
npm run seed
```
*(Or run `npm run seed:admin` to create only the initial Admin account.)*

**Default Demo Accounts (from `npm run seed`):**
- **Admin:** `admin@careerbridge.edu` / `Admin@12345`
- **Student:** `aarav@careerbridge.edu` / `Student@123`
- **Mentor (Approved):** `ananya.mentor@careerbridge.edu` / `Mentor@123`

### 4. Frontend Setup
```bash
cd D:\CareerBridge\frontend
npm install
copy .env.example .env
```

---

## Running Frontend & Backend Separately

**Terminal 1 — Backend (http://localhost:5000):**
```bash
cd D:\CareerBridge\backend
npm run dev
```

**Terminal 2 — Frontend (http://localhost:5173):**
```bash
cd D:\CareerBridge\frontend
npm run dev
```

**Run Automated Backend Integration Tests:**
```bash
cd D:\CareerBridge\backend
npm test
```

---

## API Endpoint Reference

| Domain | Method & Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | Public | Server health check |
| Auth | `POST /api/auth/register` | Public | Register Student or Mentor |
| Auth | `POST /api/auth/login` | Public | JWT Login with strict error handling |
| Auth | `GET /api/auth/me` | Auth | Current user & profile |
| Auth | `POST /api/auth/forgot-password` | Public | Generate password reset link |
| Auth | `PUT /api/auth/preferences` | Auth | Update email/SMS preferences |
| Public | `GET /api/public/landing` | Public | Landing page courses, mentors, reviews |
| Public | `POST /api/public/contact` | Public | Contact form inquiry |
| Learning | `GET /api/learning/categories` | Public | 8 learning categories |
| Learning | `GET /api/learning/modules` | Optional Auth | Published modules + user progress |
| Learning | `GET /api/learning/modules/:id` | Optional Auth | Lessons, PDFs, related MCQs |
| Learning | `POST /api/learning/modules/:mId/lessons/:lId/complete` | Auth | Mark lesson completed |
| Learning | `GET /api/learning/resources/:id/download` | Auth | Download actual PDF study guide |
| Learning | `POST /api/learning/resources/upload` | Admin | Upload PDF notes |
| Practice | `GET /api/practice/topics` | Public | Practice topics & quizzes |
| Practice | `POST /api/practice/start` | Auth | Fetch sanitized MCQs |
| Practice | `POST /api/practice/submit` | Auth | Grade & save quiz attempt |
| Puzzles | `GET /api/puzzles` | Optional Auth | List puzzles + daily puzzle |
| Puzzles | `POST /api/puzzles/:id/solve` | Auth | Validate puzzle answer & award points |
| Mock Tests | `GET /api/tests` | Optional Auth | List mock tests & access status |
| Mock Tests | `POST /api/tests/:id/start` | Auth | Start timed test attempt |
| Mock Tests | `POST /api/tests/attempts/:id/submit` | Auth | Server-side test scoring & breakdown |
| Student | `GET /api/student/dashboard` | Student | Real student dashboard metrics |
| Student | `GET /api/student/performance` | Student | Detailed topic & timeline analytics |
| Student | `GET/PUT /api/student/profile` | Student | View & update student profile |
| Mentors | `GET /api/mentors/discover` | Public | Discover approved mentors |
| Mentors | `GET /api/mentors/public/:id` | Public | Mentor services, open slots, reviews |
| Mentor | `GET /api/mentor/dashboard` | Mentor | Mentor KPIs, bookings, reviews |
| Mentor | `PUT /api/mentor/profile` | Mentor | Update mentor details |
| Mentor | `POST /api/mentor/services` | Mentor | Create mentorship service |
| Mentor | `POST /api/mentor/slots` | Mentor | Add available time slot |
| Mentor | `PUT /api/mentor/bookings/:id/status` | Mentor | Accept, reject, or complete booking |
| Bookings | `POST /api/bookings` | Student | Reserve mentor slot (conflict-safe) |
| Bookings | `GET /api/bookings/my` | Student | Student's bookings |
| Reviews | `POST /api/reviews` | Student | Submit verified review (completed only) |
| Payments | `POST /api/payments/create-order` | Auth | Create Razorpay order (+ optional QR) |
| Payments | `POST /api/payments/verify` | Optional Auth | Verify HMAC signature & unlock |
| Donations | `POST /api/donations/create-order` | Optional Auth | Create sponsorship donation order |
| Donations | `GET /api/donations/public` | Public | Transparent sponsorship ledger |
| Chatbot | `POST /api/chat/ask` | Optional Auth | Ask CareerBridge Assistant |
| Admin | `GET /api/admin/overview` | Admin | Platform KPIs & integration status |
| Admin | `GET /api/admin/users` & `PUT .../toggle-active` | Admin | Manage student/mentor accounts |
| Admin | `PUT /api/admin/mentors/:id/approval` | Admin | Approve or reject mentors |
| Admin | `POST /api/admin/notifications/announce` | Admin | Send Email/SMS/In-app announcements |
