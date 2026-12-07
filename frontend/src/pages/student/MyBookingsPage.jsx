import React, { useEffect, useState } from 'react';
import { Calendar, Star, ExternalLink, XCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const MyBookingsPage = () => {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadBookings = () => {
    setLoading(true);
    api
      .get('/mentors/bookings/my')
      .then((res) => setBookings(res.data.bookings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (id) => {
    try {
      await api.patch(`/mentors/bookings/${id}/status`, {
        status: 'cancelled',
        cancellationReason: 'Cancelled by student',
      });
      toast.info('Booking cancelled.');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel booking.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        bookingId: reviewBooking._id,
        rating: Number(rating),
        comment,
      });
      toast.success('Verified review submitted!');
      setReviewBooking(null);
      setComment('');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit review.');
    }
  };

  return (
    <DashboardLayout title="My Bookings" subtitle="Manage upcoming and completed mentor sessions">
      {loading ? (
        <LoadingSpinner />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description="Book a mentor session from Find Mentors to get started."
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Card key={b._id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    tone={
                      b.status === 'completed'
                        ? 'green'
                        : b.status === 'confirmed'
                        ? 'navy'
                        : b.status === 'pending'
                        ? 'amber'
                        : 'red'
                    }
                  >
                    {b.status}
                  </Badge>
                  <Badge tone="slate">{b.paymentStatus}</Badge>
                </div>
                <h3 className="font-bold text-navy-900">{b.serviceTitle}</h3>
                <p className="text-sm text-charcoal-600">
                  Mentor: <strong>{b.mentor?.fullName}</strong> · {b.date} ({b.timeSlot}) ·{' '}
                  {b.price === 0 ? 'Free' : `₹${b.price}`}
                </p>
                {b.meetingLink && b.status === 'confirmed' && (
                  <a
                    href={b.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gold-600 underline mt-1"
                  >
                    Join Session Link <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                {['pending', 'awaiting_payment', 'confirmed'].includes(b.status) && (
                  <Button variant="outline" size="sm" onClick={() => handleCancel(b._id)}>
                    <XCircle className="w-4 h-4" /> Cancel
                  </Button>
                )}
                {b.status === 'completed' && !b.hasReview && (
                  <Button variant="gold" size="sm" onClick={() => setReviewBooking(b)}>
                    <Star className="w-4 h-4" /> Leave Verified Review
                  </Button>
                )}
                {b.hasReview && <Badge tone="green">Reviewed</Badge>}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(reviewBooking)}
        onClose={() => setReviewBooking(null)}
        title={`Review ${reviewBooking?.serviceTitle || ''}`}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-navy-900 mb-1.5">Rating (1-5)</label>
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
            >
              <option value={5}>5 Stars — Outstanding</option>
              <option value={4}>4 Stars — Very Helpful</option>
              <option value={3}>3 Stars — Good</option>
              <option value={2}>2 Stars — Needs Improvement</option>
              <option value={1}>1 Star — Poor</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900 mb-1.5">
              Written Feedback
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share how this mentorship session helped your preparation..."
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
            />
          </div>
          <Button type="submit" variant="gold" className="w-full">
            Submit Verified Review
          </Button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default MyBookingsPage;
