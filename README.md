# CareerBridge

> **Learn. Practise. Assess. Connect. Grow.**

CareerBridge is a full-stack MERN (MongoDB, Express, React, Node.js) career development, learning, assessment, and mentorship platform built to help students prepare for campus placements and employment opportunities.

---

## Project Architecture

```text
CareerBridge/
├── frontend/                  # React + Vite + Tailwind CSS client
│   ├── src/
│   │   ├── components/        # Reusable UI (common, layout, cards, chatbot)
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── hooks/             # useAuth
│   │   ├── pages/             # public, auth, student, mentor, admin
│   │   ├── services/          # Axios API client & asset resolver
│   │   └── utils/             # Shared client-side validators
│   ├── .env.example
│   └── package.json
├── backend/                   # Node.js + Express + Mongoose API server
│   ├── config/                # DB connection & environment config
│   ├── controllers/           # Domain business logic
│   ├── middleware/            # JWT auth, RBAC, Multer uploads, rate limiters, errors
│   ├── models/                # 20 Mongoose schemas with indexes & refs
│   ├── routes/                # REST API route modules
│   ├── services/              # Razorpay, Gemini AI, Nodemailer SMTP, Twilio/MSG91 SMS
│   ├── tests/                 # Automated API & workflow tests
│   ├── utils/                 # Phone validation, admin seeder, sample data seeder
│   ├── validators/            # express-validator request rules
│   ├── uploads/               # PDF notes, avatars, module thumbnails
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested with v24)
- **npm** v9+
- **MongoDB Atlas** cluster (or local MongoDB instance)
- Optional keys for external services (the app runs cleanly and shows setup notices/dev-previews if omitted):
  - **Razorpay Test Mode** (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`)
  - **Gemini API** (`GEMINI_API_KEY`) for CareerBridge Assistant
  - **SMTP** (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) for Nodemailer emails
  - **Twilio or MSG91** for SMS notifications

---

## Setup & Installation

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set your `MONGO_URI` (MongoDB Atlas connection string) and `JWT_SECRET`.

### 2. Seed Initial Admin & Sample Data

Create the initial administrator account securely (configured via `ADMIN_*` vars in `backend/.env`):

```bash
cd backend
npm run seed:admin
```

Seed sample categories, learning modules, lessons, downloadable PDF cheat sheets, MCQs, quizzes, puzzles, mock tests, a demo student, and two approved mentors:

```bash
cd backend
npm run seed
```

> **Seeded Demo Accounts (for local testing only — change passwords in production):**
> - Admin: `admin@careerbridge.in` / `Admin@12345`
> - Student: `student@careerbridge.in` / `Student@123`
> - Mentor: `priya.mentor@careerbridge.in` / `Mentor@123`

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Ensure `frontend/.env` points to your running backend:

```env
VITE_API_URL=http://localhost:5000/api
VITE_BACKEND_ORIGIN=http://localhost:5000
```

---

## Running the Application

Run **backend** and **frontend** in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
cd frontend
npm run dev
```

To build the frontend for production:

```bash
cd frontend
npm run build
```

To run backend automated integration tests:

```bash
cd backend
npm test
```

---

## API Endpoint Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new Student or Mentor (strict validation, bcrypt hashing, no auto-login)
- `POST /api/auth/login` — Authenticate and receive JWT (`1d` or `30d` with Remember Me)
- `POST /api/auth/forgot-password` — Generate password reset token & email notification
- `POST /api/auth/reset-password` — Reset password using valid token
- `GET /api/auth/me` — Get current authenticated user
- `PUT /api/auth/notification-preferences` — Update Email, SMS, and promotional consent preferences
- `PUT /api/auth/change-password` — Update account password

### Learning Academy & PDFs (`/api/academy`)
- `GET /api/academy/categories` — List active categories
- `POST/PUT/DELETE /api/academy/categories` — Admin category CRUD
- `GET /api/academy/modules` — Filter published modules by category, difficulty, search
- `GET /api/academy/modules/:id` — Get module lessons, progress, and PDF resources (enforces premium unlock)
- `POST /api/academy/modules/:moduleId/lessons/:lessonId/complete` — Student marks lesson complete
- `POST /api/academy/resources/upload` — Admin uploads PDF study guide (`.pdf`, max 10 MB)
- `GET /api/academy/resources/:id/download` — Authenticated real PDF file download
- `GET /api/academy/my-downloads` — Student's downloaded PDF history

### Practice Zone (`/api/practice`)
- `GET/POST/PUT/DELETE /api/practice/questions` — Admin Question Bank CRUD
- `GET /api/practice/quizzes` — List available quizzes
- `GET /api/practice/session/start` — Start quiz/topic/random practice (correct answers stripped)
- `POST /api/practice/session/submit` — Server-side grading + explanations
- `GET /api/practice/attempts` — Student quiz attempt history

### Puzzle Zone (`/api/puzzles`)
- `GET /api/puzzles` — List puzzles & student completion status
- `GET /api/puzzles/daily` — Get active Daily Puzzle
- `POST /api/puzzles/:id/submit` — Validate puzzle answer server-side and award points
- `POST/PUT/DELETE /api/puzzles` — Admin puzzle CRUD

### Mock Tests (`/api/tests`)
- `GET /api/tests` — List placement mock tests & unlock status
- `POST /api/tests/:id/start` — Start timed mock test session
- `POST /api/tests/submit` — Server-side scoring, topic-wise breakdown & suggestions
- `GET /api/tests/attempts` — Student mock test history

### Mentorship & Bookings (`/api/mentors`)
- `GET /api/mentors` — Public/student search & filter approved mentors
- `GET /api/mentors/:id` — Approved mentor profile, services, slots & verified reviews
- `GET /api/mentors/dashboard` — Mentor portal stats, bookings & reviews
- `PUT /api/mentors/profile` — Mentor updates profile, services & availability slots
- `POST /api/mentors/bookings` — Student creates booking (double-booking prevented)
- `PATCH /api/mentors/bookings/:id/status` — Confirm, reject, complete, or cancel booking

### Reviews (`/api/reviews`)
- `POST /api/reviews` — Submit verified review (requires completed booking; 1 review per booking)
- `GET /api/reviews/my` — Student's submitted reviews
- `GET /api/reviews/admin/all` & `PATCH /api/reviews/admin/:id/moderate` — Admin moderation

### Payments & Donations (`/api/payments`)
- `GET /api/payments/config` — Public Razorpay test configuration status
- `POST /api/payments/create-order` — Create server-side Razorpay order (price derived from DB)
- `POST /api/payments/create-qr` — Request genuine Razorpay UPI QR if enabled
- `POST /api/payments/verify` — Verify HMAC-SHA256 Razorpay signature & fulfill access/booking/donation
- `POST /api/payments/cancel` — Record cancelled or failed checkout
- `GET /api/payments/donations/summary` — Transparent public donation totals & recent records

### Student Analytics & Profile (`/api/student`)
- `GET /api/student/dashboard` — Real DB dashboard metrics & charts
- `GET /api/student/performance` — Topic strengths, weaknesses & time-series progress
- `GET/PUT /api/student/profile` — Manage student academic profile

### AI Chatbot (`/api/chatbot`)
- `POST /api/chatbot/message` — Send message to CareerBridge Assistant (rate-limited)
- `GET/DELETE /api/chatbot/history` — Read or clear persisted chat history

### Admin Portal (`/api/admin`)
- `GET /api/admin/overview` — Platform-wide KPI counts & revenue
- `GET /api/admin/users`, `PATCH /api/admin/users/:id/toggle-active`, `POST /api/admin/users/create-admin`
- `GET /api/admin/mentors`, `PATCH /api/admin/mentors/:id/approval`
- `GET /api/admin/bookings`, `GET /api/admin/payments-donations`, `GET /api/admin/analytics`
- `POST /api/admin/notifications/announce`, `GET /api/admin/notifications/logs`
