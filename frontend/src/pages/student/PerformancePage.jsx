import { useState, useEffect } from 'react';
import { Award, TrendingUp, Target, BookOpen, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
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
  EmptyState,
  ErrorAlert,
} from '../../components/common/UI';
import api from '../../services/api';

export default function PerformancePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/student/performance');
      setData(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load performance analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="My Performance">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="My Performance">
        <ErrorAlert message={error} onRetry={load} />
      </DashboardLayout>
    );
  }

  const { summary, strongTopics, weakTopics, topicSummaries, timeline } = data;

  return (
    <DashboardLayout title="My Performance">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Tests & Quizzes"
            value={summary.testsAttempted + summary.quizzesCompleted}
            subtitle={`${summary.testsAttempted} tests • ${summary.quizzesCompleted} quizzes`}
            icon={Target}
            accent="navy"
          />
          <StatCard
            title="Average Score"
            value={`${summary.averageScore}%`}
            subtitle="Calculated from DB records"
            icon={TrendingUp}
            accent="gold"
          />
          <StatCard
            title="Highest Score"
            value={`${summary.highestScore}%`}
            subtitle="Personal best"
            icon={Award}
            accent="emerald"
          />
          <StatCard
            title="Module Completion"
            value={`${summary.moduleCompletionPercent}%`}
            subtitle={`${summary.completedModules}/${summary.totalModules} modules completed`}
            icon={BookOpen}
            accent="navy"
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1D3A]">Progress Over Time</h2>
            {timeline.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#C59B27"
                      strokeWidth={3}
                      dot={{ fill: '#0B1D3A', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No assessment timeline yet"
                description="Complete quizzes or mock tests to track your score trajectory."
              />
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1D3A]">Accuracy by Topic</h2>
            {topicSummaries.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topicSummaries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD0" />
                    <XAxis dataKey="topic" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="averageAccuracy" fill="#0B1D3A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No topic analytics yet" />
            )}
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="space-y-3">
            <h3 className="font-bold text-[#0B1D3A] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Strong Topics (≥ 70%)
            </h3>
            {strongTopics.length === 0 ? (
              <p className="text-sm text-slate-500">Score 70% or higher on topic assessments to unlock strong topic badges.</p>
            ) : (
              strongTopics.map((t, i) => (
                <ProgressBar key={i} value={t.averageAccuracy} label={`${t.topic} (${t.attempts} attempts)`} />
              ))
            )}
          </Card>

          <Card className="space-y-3">
            <h3 className="font-bold text-[#0B1D3A] flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600" /> Topics to Improve (&lt; 70%)
            </h3>
            {weakTopics.length === 0 ? (
              <p className="text-sm text-slate-500">No weak topics detected across your completed attempts.</p>
            ) : (
              weakTopics.map((t, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{t.topic}</span>
                    <Badge tone="amber">{t.averageAccuracy}%</Badge>
                  </div>
                  <ProgressBar value={t.averageAccuracy} showPercent={false} />
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
