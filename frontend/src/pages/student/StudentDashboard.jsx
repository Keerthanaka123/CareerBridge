import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Award,
  TrendingUp,
  Calendar,
  Sparkles,
  ArrowRight,
  Puzzle,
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
import {
  StatCard,
  Card,
  Badge,
  ProgressBar,
  LoadingSpinner,
  ErrorAlert,
  EmptyState,
  Button,
} from '../../components/common/UI';
import api from '../../services/api';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Student Dashboard">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Student Dashboard">
        <ErrorAlert message={error} onRetry={fetchDashboard} />
      </DashboardLayout>
    );
  }

  const {
    stats,
    upcomingBookings,
    recentActivity,
    recommendedModules,
    dailyChallenge,
    badges,
    charts,
  } = data;

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Modules Completed"
            value={`${stats.modulesCompleted} / ${stats.totalModules}`}
            subtitle={`${stats.currentLearningProgress}% overall academy progress`}
            icon={BookOpen}
            accent="navy"
          />
          <StatCard
            title="Quizzes & Tests"
            value={stats.quizzesAttempted + stats.testsAttempted}
            subtitle={`${stats.quizzesAttempted} quizzes • ${stats.testsAttempted} mock tests`}
            icon={CheckCircle2}
            accent="gold"
          />
          <StatCard
            title="Average Score"
            value={`${stats.averageTestScore}%`}
            subtitle="Across quizzes & mock tests"
            icon={TrendingUp}
            accent="emerald"
          />
          <StatCard
            title="Skill Points"
            value={stats.points}
            subtitle={`${stats.puzzlesSolved} puzzles solved`}
            icon={Award}
            accent="gold"
          />
        </div>

        {/* Overall Progress + Daily Challenge */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0B1D3A]">Assessment Performance Trend</h2>
                <p className="text-xs text-slate-500">Real scores from your recent quizzes and mock tests</p>
              </div>
              <Link to="/student/performance" className="text-xs font-semibold text-[#946F0E] hover:underline">
                Full Analytics →
              </Link>
            </div>
            {charts.scoreTrend.length > 0 ? (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.scoreTrend}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C59B27" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#C59B27" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#0B1D3A"
                      strokeWidth={2.5}
                      fill="url(#scoreGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No quiz or test attempts yet"
                description="Attempt a quiz in Practice Zone or a timed Mock Test to visualize your score trend."
                action={
                  <Link to="/student/practice">
                    <Button size="sm">Start Practicing</Button>
                  </Link>
                }
              />
            )}
          </Card>

          <Card className="cb-navy-gradient text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Badge tone="gold">Daily Challenge</Badge>
                <Puzzle className="w-5 h-5 text-[#DFB94A]" />
              </div>
              {dailyChallenge ? (
                <>
                  <h3 className="text-xl font-bold text-white">{dailyChallenge.title}</h3>
                  <p className="text-xs text-[#DFB94A] mt-1">
                    {dailyChallenge.category} • {dailyChallenge.difficulty} • +{dailyChallenge.points} pts
                  </p>
                  <p className="text-sm text-slate-200 mt-3 line-clamp-4">{dailyChallenge.prompt}</p>
                </>
              ) : (
                <p className="text-sm text-slate-200">Check Puzzle Zone for today’s brain teaser!</p>
              )}
            </div>
            <Link to="/student/puzzles" className="mt-5 block">
              <Button variant="gold" size="sm" className="w-full">
                Solve Daily Puzzle <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </Card>
        </div>

        {/* Learning Progress Chart & Upcoming Mentor Sessions */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0B1D3A]">Module Learning Progress</h2>
              <ProgressBar value={stats.currentLearningProgress} showPercent />
            </div>
            {charts.moduleProgressChart.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.moduleProgressChart} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD0" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="progress" fill="#0B1D3A" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No module progress recorded yet"
                description="Open any module in Learning Academy and mark lessons complete to track progress."
                action={
                  <Link to="/student/academy">
                    <Button size="sm">Open Learning Academy</Button>
                  </Link>
                }
              />
            )}
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0B1D3A]">Upcoming Mentor Sessions</h2>
              <Link to="/student/mentors" className="text-xs font-semibold text-[#946F0E] hover:underline">
                Book Mentor →
              </Link>
            </div>
            {upcomingBookings.length > 0 ? (
              <div className="space-y-3">
                {upcomingBookings.map((b) => (
                  <div
                    key={b._id}
                    className="p-3.5 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]/60 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0B1D3A]">{b.serviceTitle}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        with {b.mentor?.fullName} • {b.date} ({b.startTime}–{b.endTime})
                      </p>
                    </div>
                    <Badge tone={b.status === 'confirmed' ? 'green' : 'amber'}>{b.status}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No upcoming sessions"
                description="Connect with verified mentors for mock interviews, resume reviews, and career clarity."
                action={
                  <Link to="/student/mentors">
                    <Button size="sm" variant="gold">
                      <Calendar className="w-4 h-4" /> Find Mentors
                    </Button>
                  </Link>
                }
              />
            )}
          </Card>
        </div>

        {/* Recommended Modules, Recent Activity & Badges */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0B1D3A]">Recommended Modules</h2>
              <Link to="/student/academy" className="text-xs font-semibold text-[#946F0E] hover:underline">
                View All →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {recommendedModules.map((mod) => (
                <Link
                  key={mod._id}
                  to={`/student/academy/${mod._id}`}
                  className="p-4 rounded-xl border border-[#E8DFD0] hover:border-[#C59B27] bg-[#FAF7F2]/40 transition block"
                >
                  <Badge tone="navy">{mod.category?.name || 'Module'}</Badge>
                  <h3 className="font-bold text-sm text-[#0B1D3A] mt-2">{mod.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{mod.shortDescription}</p>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#0B1D3A] mb-3">Achievement Badges</h2>
              {badges.length > 0 ? (
                <div className="space-y-2">
                  {badges.map((b, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0]">
                      <Sparkles className="w-4 h-4 text-[#C59B27] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-[#0B1D3A]">{b.name}</p>
                        <p className="text-[11px] text-slate-500">{b.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Complete modules and puzzles to earn badges.</p>
              )}
            </div>

            <div className="pt-4 border-t border-[#E8DFD0]">
              <h3 className="text-sm font-bold text-[#0B1D3A] mb-2">Recent Activity</h3>
              {recentActivity.length > 0 ? (
                <ul className="space-y-2 text-xs">
                  {recentActivity.map((act, idx) => (
                    <li key={idx} className="flex justify-between gap-2 text-slate-600">
                      <span className="truncate font-medium text-[#0B1D3A]">{act.title}</span>
                      <span className="shrink-0 text-[#946F0E]">{act.detail}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Your study & test activity will appear here.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
