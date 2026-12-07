import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import CareerBridgeChatbot from './components/chatbot/CareerBridgeChatbot';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import DonationsPage from './pages/public/DonationsPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import LearningAcademyPage from './pages/student/LearningAcademyPage';
import ModuleReaderPage from './pages/student/ModuleReaderPage';
import PracticeZonePage from './pages/student/PracticeZonePage';
import PuzzleZonePage from './pages/student/PuzzleZonePage';
import MockTestsPage from './pages/student/MockTestsPage';
import TestRunnerPage from './pages/student/TestRunnerPage';
import PerformancePage from './pages/student/PerformancePage';
import FindMentorsPage from './pages/student/FindMentorsPage';
import MyBookingsPage from './pages/student/MyBookingsPage';
import PaymentsPage from './pages/student/PaymentsPage';
import ReviewsPage from './pages/student/ReviewsPage';
import MyDownloadsPage from './pages/student/MyDownloadsPage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import SettingsPage from './pages/student/SettingsPage';

// Mentor Pages
import MentorDashboard from './pages/mentor/MentorDashboard';
import MentorProfilePage from './pages/mentor/MentorProfilePage';
import MentorBookingsPage from './pages/mentor/MentorBookingsPage';
import MentorReviewsPage from './pages/mentor/MentorReviewsPage';
import MentorEarningsPage from './pages/mentor/MentorEarningsPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminMentorsPage from './pages/admin/AdminMentorsPage';
import AdminModulesPage from './pages/admin/AdminModulesPage';
import AdminPdfsPage from './pages/admin/AdminPdfsPage';
import AdminQuestionsPage from './pages/admin/AdminQuestionsPage';
import AdminQuizzesPage from './pages/admin/AdminQuizzesPage';
import AdminTestsPage from './pages/admin/AdminTestsPage';
import AdminPuzzlesPage from './pages/admin/AdminPuzzlesPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/academy" element={<LearningAcademyPage publicMode />} />
            <Route path="/practice" element={<PracticeZonePage publicMode />} />
            <Route path="/mock-tests" element={<MockTestsPage publicMode />} />
            <Route path="/mentors" element={<FindMentorsPage publicMode />} />
            <Route path="/donations" element={<DonationsPage />} />

            {/* Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Student Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/academy" element={<LearningAcademyPage />} />
              <Route path="/student/academy/:id" element={<ModuleReaderPage />} />
              <Route path="/student/practice" element={<PracticeZonePage />} />
              <Route path="/student/puzzles" element={<PuzzleZonePage />} />
              <Route path="/student/tests" element={<MockTestsPage />} />
              <Route path="/student/tests/:id/run" element={<TestRunnerPage />} />
              <Route path="/student/performance" element={<PerformancePage />} />
              <Route path="/student/mentors" element={<FindMentorsPage />} />
              <Route path="/student/bookings" element={<MyBookingsPage />} />
              <Route path="/student/payments" element={<PaymentsPage />} />
              <Route path="/student/reviews" element={<ReviewsPage />} />
              <Route path="/student/downloads" element={<MyDownloadsPage />} />
              <Route path="/student/profile" element={<StudentProfilePage />} />
              <Route path="/student/settings" element={<SettingsPage />} />
            </Route>

            {/* Mentor Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['mentor']} />}>
              <Route path="/mentor/dashboard" element={<MentorDashboard />} />
              <Route path="/mentor/profile" element={<MentorProfilePage />} />
              <Route path="/mentor/bookings" element={<MentorBookingsPage />} />
              <Route path="/mentor/reviews" element={<MentorReviewsPage />} />
              <Route path="/mentor/earnings" element={<MentorEarningsPage />} />
              <Route path="/mentor/settings" element={<SettingsPage />} />
            </Route>

            {/* Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/students" element={<AdminUsersPage />} />
              <Route path="/admin/mentors" element={<AdminMentorsPage />} />
              <Route path="/admin/modules" element={<AdminModulesPage />} />
              <Route path="/admin/pdfs" element={<AdminPdfsPage />} />
              <Route path="/admin/questions" element={<AdminQuestionsPage />} />
              <Route path="/admin/quizzes" element={<AdminQuizzesPage />} />
              <Route path="/admin/tests" element={<AdminTestsPage />} />
              <Route path="/admin/puzzles" element={<AdminPuzzlesPage />} />
              <Route path="/admin/bookings" element={<AdminBookingsPage />} />
              <Route path="/admin/payments" element={<AdminPaymentsPage view="payments" />} />
              <Route path="/admin/donations" element={<AdminPaymentsPage view="donations" />} />
              <Route path="/admin/reviews" element={<AdminReviewsPage />} />
              <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* Floating AI Chatbot available throughout the application */}
          <CareerBridgeChatbot />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
