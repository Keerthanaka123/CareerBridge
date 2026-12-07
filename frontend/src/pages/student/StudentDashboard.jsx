import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Award,
  Calendar,
  TrendingUp,
  Puzzle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/cards/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ProgressBar from '../../components/common/ProgressBar';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/student/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Student Dashboard" subtitle="Loading your learning overview...">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || { performanceSeries: [], moduleProgressSeries: [] };

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName}`}
      subtitle="Track your modules, assessments, mentor sessions, and daily challenges"
    >
      <div className="space-y-6">
        {/* Top Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <StatCard
            title="Modules Completed"
            value={`${stats.modulesCompleted || 0}/${stats.totalPublishedModules || 0}`}
            subtitle="Learning Academy"
            icon={CheckCircle2}
            accent="navy"
          />
          <StatCard
            title="Learning Progress"
            value={`${stats.currentLearningProgress || 0}%`}
            subtitle="Overall completion"
            icon={BookOpen}
            accent="gold"
          />
          <StatCard
            title="Quizzes Attempted"
            value={stats.quizzesAttempted || 0}
            subtitle="Practice Zone"
            icon={HelpCircle}
            accent="navy"
          />
          <StatCard
            title="Avg Test Score"
            value={`${stats.averageTestScore || 0}%`}
            subtitle="Mock Assessments"
            icon={TrendingUp}
            accent="gold"
          />
          <StatCard
            title="Upcoming Sessions"
            value={stats.upcomingSessionsCount || 0}
            subtitle={`${stats.puzzlePoints || 0} Puzzle Pts`}
            icon={Calendar}
            accent="navy"
          />
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Quiz & Test Performance</h2>
                <p className="text-xs text-charcoal-500">Recent assessment scores (%)</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/student/performance')}>
                Full Analytics <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
            {charts.performanceSeries.length === 0 ? (
              <div className="py-12 text-center text-sm text-charcoal-500">
                Attempt a quiz or mock test to see your live performance chart.
              </div>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.performanceSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7DCCB" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#0B1D3A"
                      fill="#D4AF37"
                      fillOpacity={0.28}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Module Completion Progress</h2>
                <p className="text-xs text-charcoal-500">Active Learning Academy modules</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/student/academy')}>
                Academy <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
            {charts.moduleProgressSeries.length === 0 ? (
              <div className="py-12 text-center text-sm text-charcoal-500">
                Start a Learning Academy module to track lesson progress here.
              </div>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.moduleProgressSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7DCCB" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="completion" fill="#0B1D3A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        {/* Daily Challenge, Upcoming Sessions, Badges */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="navy-gradient text-white">
            <div className="flex items-center justify-between mb-3">
              <Badge tone="gold" className="bg-gold-400/20 text-gold-300 border-gold-400/40">
                <Sparkles className="w-3.5 h-3.5" /> Daily Challenge
              </Badge>
              <Puzzle className="w-5 h-5 text-gold-400" />
            </div>
            {data?.dailyChallenge ? (
              <>
                <h3 className="text-lg font-bold">{data.dailyChallenge.title}</h3>
                <p className="text-xs text-ivory-200 mt-1">
                  {data.dailyChallenge.category} · {data.dailyChallenge.difficulty} · +{data.dailyChallenge.points} pts
                </p>
                <div className="mt-4">
                  <Button
                    variant="gold"
                    size="sm"
                    onClick={() => navigate('/student/puzzles')}
                  >
                    {data.dailyChallenge.isSolved ? 'Solved! View Puzzles' : 'Solve Daily Puzzle'}
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-ivory-200">No daily puzzle available right now.</p>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-navy-900">Upcoming Mentor Sessions</h3>
              <Button variant="ghost" size="sm" onClick={() => navigate('/student/bookings')}>
                View All
              </Button>
            </div>
            {(data?.upcomingSessions || []).length === 0 ? (
              <div className="text-sm text-charcoal-500 py-4">
                No upcoming mentor sessions.{' '}
                <button
                  onClick={() => navigate('/student/mentors')}
                  className="text-navy-900 font-semibold underline"
                >
                  Find a Mentor
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.upcomingSessions.map((b) => (
                  <div key={b._id} className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 text-xs">
                    <p className="font-bold text-navy-900">{b.serviceTitle}</p>
                    <p className="text-charcoal-600 mt-0.5">
                      With {b.mentor?.fullName} · {b.date} ({b.timeSlot})
                    </p>
                    <Badge tone={b.status === 'confirmed' ? 'green' : 'amber'} className="mt-1.5">
                      {b.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-navy-900">Achievement Badges</h3>
              <Award className="w-5 h-5 text-gold-500" />
            </div>
            {(data?.badges || []).length === 0 ? (
              <p className="text-sm text-charcoal-500 py-4">
                Complete modules, score 70%+ in quizzes, or solve puzzles to unlock achievement badges!
              </p>
            ) : (
              <div className="space-y-2">
                {data.badges.map((b, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-gold-400/10 border border-gold-400/30 flex items-center gap-2.5"
                  >
                    <Award className="w-5 h-5 text-gold-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-navy-900">{b.name}</p>
                      <p className="text-[11px] text-charcoal-600">{b.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Recent Activity & Recommended Modules */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <h3 className="text-base font-bold text-navy-900 mb-3">Recent Activity</h3>
            {(data?.recentActivity || []).length === 0 ? (
              <p className="text-sm text-charcoal-500 py-4">No recent activity recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.recentActivity.map((act, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-ivory-50 border border-ivory-200 text-sm"
                  >
                    <span className="font-medium text-navy-900">{act.title}</span>
                    <span className="text-xs text-charcoal-500">
                      {new Date(act.date).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-navy-900">Recommended Modules</h3>
              <Button variant="ghost" size="sm" onClick={() => navigate('/student/academy')}>
                Explore All
              </Button>
            </div>
            <div className="space-y-3">
              {(data?.recommendedModules || []).map((mod) => (
                <div
                  key={mod._id}
                  onClick={() => navigate(`/student/academy/${mod._id}`)}
                  className="p-3 rounded-xl bg-ivory-50 hover:bg-ivory-200/60 border border-ivory-200 cursor-pointer transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 truncate">{mod.title}</p>
                    <p className="text-xs text-charcoal-500">
                      {mod.category?.name} · {mod.difficulty} · {mod.estimatedDuration}
                    </p>
                  </div>
                  <Badge tone={mod.isPremium ? 'gold' : 'green'}>
                    {mod.isPremium ? `₹${mod.price}` : 'Free'}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
