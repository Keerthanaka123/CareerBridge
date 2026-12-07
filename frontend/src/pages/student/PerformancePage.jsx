import React, { useEffect, useState } from 'react';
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
import { ClipboardCheck, HelpCircle, Award, TrendingUp, BookOpen } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/cards/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import ProgressBar from '../../components/common/ProgressBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const PerformancePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/student/performance')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="My Performance">
        <LoadingSpinner label="Calculating analytics from your records..." />
      </DashboardLayout>
    );
  }

  const s = data?.summary || {};

  return (
    <DashboardLayout
      title="My Performance Analytics"
      subtitle="Calculated directly from your completed quizzes, mock tests, and learning modules"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Tests Attempted" value={s.testsAttempted || 0} icon={ClipboardCheck} />
          <StatCard title="Quizzes Completed" value={s.quizzesCompleted || 0} icon={HelpCircle} accent="gold" />
          <StatCard title="Average Score" value={`${s.averageScore || 0}%`} icon={TrendingUp} />
          <StatCard title="Highest Score" value={`${s.highestScore || 0}%`} icon={Award} accent="gold" />
          <StatCard
            title="Modules Finished"
            value={`${s.completedModules || 0}/${s.totalModules || 0}`}
            icon={BookOpen}
          />
        </div>

        <Card>
          <ProgressBar
            value={s.moduleCompletionRate || 0}
            label="Overall Learning Academy Completion"
          />
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <h2 className="text-base font-bold text-navy-900 mb-4">Progress Over Time (%)</h2>
            {(data?.progressOverTime || []).length === 0 ? (
              <p className="text-sm text-charcoal-500 py-10 text-center">
                Complete quizzes or mock tests to visualize your progress trend.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.progressOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7DCCB" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#0B1D3A"
                      strokeWidth={3}
                      dot={{ fill: '#D4AF37', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-base font-bold text-navy-900 mb-4">Topic Accuracy Breakdown (%)</h2>
            {(data?.topicAnalytics || []).length === 0 ? (
              <p className="text-sm text-charcoal-500 py-10 text-center">
                No topic analytics recorded yet.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topicAnalytics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7DCCB" />
                    <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="averageAccuracy" fill="#C59B43" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <h3 className="text-base font-bold text-navy-900 mb-3">Strong Topics (≥ 70%)</h3>
            {(data?.strongTopics || []).length === 0 ? (
              <p className="text-sm text-charcoal-500">
                Keep practising to establish strong topics!
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {data.strongTopics.map((t) => (
                  <Badge key={t.topic} tone="green">
                    {t.topic} · {t.averageAccuracy}%
                  </Badge>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h3 className="text-base font-bold text-navy-900 mb-3">Topics Needing Focus (&lt; 60%)</h3>
            {(data?.weakTopics || []).length === 0 ? (
              <p className="text-sm text-charcoal-500">
                No weak topics flagged right now.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {data.weakTopics.map((t) => (
                  <Badge key={t.topic} tone="red">
                    {t.topic} · {t.averageAccuracy}%
                  </Badge>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PerformancePage;
