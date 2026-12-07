import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';

const MentorReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/mentors/dashboard')
      .then((res) => setReviews(res.data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Student Reviews" subtitle="Verified feedback from students you mentored">
      {loading ? (
        <LoadingSpinner />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          description="Student reviews will appear here after you complete sessions."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {reviews.map((r) => (
            <Card key={r._id}>
              <div className="flex items-center justify-between mb-2">
                <p className="font-bold text-navy-900">{r.student?.fullName}</p>
                <Badge tone="gold">{r.rating} ★</Badge>
              </div>
              <p className="text-xs text-charcoal-500 mb-2">{r.serviceTitle}</p>
              <p className="text-sm text-charcoal-700">{r.comment}</p>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default MentorReviewsPage;
