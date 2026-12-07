import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  BookOpen,
  HelpCircle,
  ClipboardCheck,
  Calendar,
  CreditCard,
  HeartHandshake,
  Clock,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/cards/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/overview')
      .then((res) => setOverview(res.data.overview))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Admin Overview">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const o = overview || {};

  return (
    <DashboardLayout
      title="Admin Overview Dashboard"
      subtitle="Platform-wide metrics across students, mentors, content, assessments, and payments"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <StatCard title="Total Students" value={o.totalStudents || 0} icon={Users} />
          <StatCard title="Total Mentors" value={o.totalMentors || 0} icon={ShieldCheck} accent="gold" />
          <StatCard
            title="Pending Approvals"
            value={o.pendingMentorApprovals || 0}
            subtitle="Mentor applications"
            icon={Clock}
          />
          <StatCard title="Learning Modules" value={o.totalModules || 0} icon={BookOpen} accent="gold" />
          <StatCard title="Total Quizzes" value={o.totalQuizzes || 0} icon={HelpCircle} />
          <StatCard title="Mock Tests" value={o.totalTests || 0} icon={ClipboardCheck} accent="gold" />
          <StatCard title="Total Bookings" value={o.totalBookings || 0} icon={Calendar} />
          <StatCard
            title="Successful Payments"
            value={o.successfulPaymentsCount || 0}
            subtitle={`₹${o.totalRevenue || 0} revenue`}
            icon={CreditCard}
            accent="gold"
          />
          <StatCard
            title="Donations Recorded"
            value={o.donationsCount || 0}
            subtitle={`₹${o.totalDonationsAmount || 0} raised`}
            icon={HeartHandshake}
          />
        </div>

        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4">Quick Administrative Actions</h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="gold" onClick={() => navigate('/admin/mentors')}>
              Review Pending Mentors ({o.pendingMentorApprovals || 0})
            </Button>
            <Button variant="primary" onClick={() => navigate('/admin/modules')}>
              Manage Modules & Lessons
            </Button>
            <Button variant="outline" onClick={() => navigate('/admin/pdfs')}>
              Upload PDF Study Notes
            </Button>
            <Button variant="outline" onClick={() => navigate('/admin/questions')}>
              Add MCQs to Question Bank
            </Button>
            <Button variant="outline" onClick={() => navigate('/admin/analytics')}>
              View Reports & Analytics
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
