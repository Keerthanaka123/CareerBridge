import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminReviewsPage = () => {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = () => {
    setLoading(true);
    api
      .get('/reviews/admin/all')
      .then((res) => setReviews(res.data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const moderate = async (id, moderationStatus) => {
    try {
      await api.patch(`/reviews/admin/${id}/moderate`, { moderationStatus });
      toast.success(`Review marked ${moderationStatus}.`);
      loadReviews();
    } catch {
      toast.error('Moderation update failed.');
    }
  };

  return (
    <DashboardLayout title="Reviews & Moderation" subtitle="Moderate student feedback and ensure quality">
      {loading ? (
        <LoadingSpinner />
      ) : reviews.length === 0 ? (
        <Card className="text-center py-10 text-charcoal-500">No reviews submitted yet.</Card>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <Card key={r._id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone="gold">{r.rating} ★</Badge>
                  <Badge
                    tone={
                      r.moderationStatus === 'approved'
                        ? 'green'
                        : r.moderationStatus === 'flagged'
                        ? 'amber'
                        : 'red'
                    }
                  >
                    {r.moderationStatus}
                  </Badge>
                </div>
                <p className="text-sm font-bold text-navy-900">
                  {r.student?.fullName} → Mentor: {r.mentor?.fullName} ({r.serviceTitle})
                </p>
                <p className="text-sm text-charcoal-700 mt-1">{r.comment}</p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => moderate(r._id, 'approved')}>
                  Approve
                </Button>
                <Button variant="outline" size="sm" onClick={() => moderate(r._id, 'flagged')}>
                  Flag
                </Button>
                <Button variant="danger" size="sm" onClick={() => moderate(r._id, 'hidden')}>
                  Hide
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminReviewsPage;
