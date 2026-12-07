import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';

const ReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reviews/my')
      .then((res) => setReviews(res.data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="My Reviews"
      subtitle="Verified feedback you submitted for completed mentor sessions"
    >
      {loading ? (
        <LoadingSpinner />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews submitted yet"
          description="After completing a session in My Bookings, you can submit a verified review."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <Card key={rev._id}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-navy-900">{rev.mentor?.fullName}</span>
                <Badge tone="gold">{rev.rating} ★</Badge>
              </div>
              <p className="text-xs font-semibold text-charcoal-500 mb-2">{rev.serviceTitle}</p>
              <p className="text-sm text-charcoal-700">{rev.comment}</p>
              <p className="text-[11px] text-charcoal-500 mt-3">
                Submitted {new Date(rev.createdAt).toLocaleDateString('en-IN')} · Status: {rev.moderationStatus}
              </p>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default ReviewsPage;
