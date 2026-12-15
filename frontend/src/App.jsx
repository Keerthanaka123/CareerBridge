import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import ChatbotWidget from './components/chatbot/ChatbotWidget';

import LandingPage from './pages/public/LandingPage';
import RegisterPage from './pages/auth/RegisterPage';
import LoginPage from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

import StudentDashboard from './pages/student/StudentDashboard';
import { LearningAcademyPage, ModuleDetailPage } from './pages/student/LearningAcademyPage';
import PracticeZonePage from './pages/student/PracticeZonePage';
import PuzzleZonePage from './pages/student/PuzzleZonePage';
import MockTestsPage from './pages/student/MockTestsPage';
import PerformancePage from './pages/student/PerformancePage';
import MentorsPage from './pages/student/MentorsPage';
import { MyBookingsPage, MyReviewsPage } from './pages/student/BookingsReviewsPage';
import { PaymentsPage, PublicDonatePage } from './pages/student/PaymentsDonationsPage';
import {
  StudentProfilePage,
  StudentDownloadsPage,
  NotificationSettingsPage,
} from './pages/student/StudentProfileSettings';

import {
  MentorDashboardPage,
  MentorProfilePage,
  MentorServicesSlotsPage,
  MentorBookingsPage,
  MentorReviewsPage,
} from './pages/mentor/MentorPortalPages';

import {
  AdminOverviewPage,
  AdminAnalyticsPage,
  AdminStudentsPage,
  AdminMentorsPage,
  AdminSettingsPage,
} from './pages/admin/AdminOverviewUsers';
import {
  AdminModulesPage,
  AdminPdfUploadsPage,
  AdminQuestionsPage,
  AdminQuizzesTestsPuzzlesPage,
} from './pages/admin/AdminContentManagement';
import {
  AdminBookingsPage,
  AdminPaymentsDonationsPage,
  AdminReviewsPage,
  AdminNotificationsPage,
} from './pages/admin/AdminOperations';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/academy" element={<LearningAcademyPage />} />
            <Route path="/academy/:id" element={<ModuleDetailPage />} />
            <Route path="/practice" element={<PracticeZonePage />} />
            <Route path="/mock-tests" element={<MockTestsPage />} />
            <Route path="/mentors" element={<MentorsPage />} />
            <Route path="/donate" element={<PublicDonatePage />} />

            {/* Student Portal Routes */}
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/academy"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <LearningAcademyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/academy/:id"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ModuleDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/practice"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <PracticeZonePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/puzzles"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <PuzzleZonePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/mock-tests"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MockTestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/performance"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <PerformancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/mentors"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MentorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/bookings"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MyBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/payments"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/reviews"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MyReviewsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/downloads"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDownloadsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/settings"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <NotificationSettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Mentor Portal Routes */}
            <Route
              path="/mentor/dashboard"
              element={
                <ProtectedRoute allowedRoles={['mentor']}>
                  <MentorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mentor/profile"
              element={
                <ProtectedRoute allowedRoles={['mentor']}>
                  <MentorProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mentor/services"
              element={
                <ProtectedRoute allowedRoles={['mentor']}>
                  <MentorServicesSlotsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mentor/bookings"
              element={
                <ProtectedRoute allowedRoles={['mentor']}>
                  <MentorBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mentor/reviews"
              element={
                <ProtectedRoute allowedRoles={['mentor']}>
                  <MentorReviewsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mentor/settings"
              element={
                <ProtectedRoute allowedRoles={['mentor']}>
                  <NotificationSettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Portal Routes */}
            <Route
              path="/admin/overview"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminOverviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/mentors"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminMentorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/modules"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminModulesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/pdfs"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPdfUploadsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/questions"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminQuestionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/quizzes"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminQuizzesTestsPuzzlesPage mode="quizzes" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/tests"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminQuizzesTestsPuzzlesPage mode="tests" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/puzzles"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminQuizzesTestsPuzzlesPage mode="puzzles" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPaymentsDonationsPage mode="payments" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/donations"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPaymentsDonationsPage mode="donations" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminReviewsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/notifications"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminNotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminSettingsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <ChatbotWidget />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
