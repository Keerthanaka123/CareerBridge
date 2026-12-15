import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Star, CreditCard, ExternalLink, XCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Card,
  Badge,
  Button,
  Modal,
  Textarea,
  LoadingSpinner,
  EmptyState,
} from '../../components/common/UI';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const cancelBooking = async (id) => {
    try {
      await api.put(`/bookings/${id}/cancel`, { reason: 'Cancelled by student' });
      showToast('Booking cancelled and slot released.', 'info');
      loadBookings();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not cancel booking.', 'error');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post('/reviews', { bookingId: reviewBooking._id, rating, comment });
      showToast('Verified review published! Thank you.', 'success');
      setReviewBooking(null);
      setComment('');
      loadBookings();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <DashboardLayout title="My Bookings">
      {loading ? (
        <LoadingSpinner />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No mentor bookings yet"
          description="Discover verified mentors and reserve a 1-on-1 session."
          action={
            <Button onClick={() => navigate('/student/mentors')}>
              <Calendar className="w-4 h-4" /> Find Mentors
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Card key={b._id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[#0B1D3A]">{b.serviceTitle}</h3>
                  <Badge
                    tone={
                      b.status === 'completed'
                        ? 'green'
                        : b.status === 'confirmed'
                        ? 'navy'
                        : b.status === 'cancelled' || b.status === 'rejected'
                        ? 'red'
                        : 'amber'
                    }
                  >
                    {b.status}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">
                  Mentor: {b.mentor?.fullName} ({b.mentorProfile?.professionalTitle}) • {b.date} (
                  {b.startTime}–{b.endTime})
                </p>
                <p className="text-xs text-slate-500">
                  Fee: {b.price === 0 ? 'Free' : `₹${b.price}`} • Payment: {b.paymentStatus}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'pending_payment' && b.paymentStatus !== 'paid' && (
                  <Button
                    size="sm"
                    variant="gold"
                    onClick={() => navigate(`/student/payments?type=mentor_booking&ref=${b._id}`)}
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Pay Now (₹{b.price})
                  </Button>
                )}
                {b.meetingLink && b.status === 'confirmed' && (
                  <a href={b.meetingLink} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="primary">
                      <ExternalLink className="w-3.5 h-3.5" /> Join Session
                    </Button>
                  </a>
                )}
                {['pending_payment', 'pending', 'confirmed'].includes(b.status) && (
                  <Button size="sm" variant="outline" onClick={() => cancelBooking(b._id)}>
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </Button>
                )}
                {b.status === 'completed' && !b.hasReviewed && (
                  <Button size="sm" variant="gold" onClick={() => setReviewBooking(b)}>
                    <Star className="w-3.5 h-3.5" /> Write Review
                  </Button>
                )}
                {b.hasReviewed && <Badge tone="green">Reviewed</Badge>}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(reviewBooking)}
        onClose={() => setReviewBooking(null)}
        title={`Review Session: ${reviewBooking?.serviceTitle || ''}`}
      >
        <form onSubmit={submitReview} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#0B1D3A] mb-1.5">Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  className={`px-3 py-1.5 rounded-lg border text-sm font-bold cursor-pointer ${
                    rating >= num
                      ? 'bg-[#C59B27] text-[#0B1D3A] border-[#C59B27]'
                      : 'bg-white border-[#E2D9C8] text-slate-400'
                  }`}
                >
                  ★ {num}
                </button>
              ))}
            </div>
          </div>
          <Textarea
            label="Your Feedback"
            rows={4}
            required
            minLength={5}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share what helped you most in this mentorship session..."
          />
          <Button type="submit" variant="gold" loading={submittingReview} className="w-full">
            Submit Verified Review
          </Button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

export function MyReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reviews/my')
      .then(({ data }) => setReviews(data.reviews || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="My Reviews">
      {loading ? (
        <LoadingSpinner />
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No reviews submitted yet"
          description="After completing a mentor session, you can leave a verified rating from My Bookings."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {reviews.map((r) => (
            <Card key={r._id} className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#0B1D3A]">{r.serviceTitle}</p>
                <Badge tone={r.moderationStatus === 'approved' ? 'green' : 'amber'}>
                  {r.moderationStatus}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">Mentor: {r.mentor?.fullName} • ★ {r.rating}/5</p>
              <p className="text-sm text-slate-700">{r.comment}</p>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
