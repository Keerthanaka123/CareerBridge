import React, { useEffect, useState } from 'react';
import { Check, X, CheckCircle2, Calendar } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const MentorBookingsPage = () => {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptModal, setAcceptModal] = useState(null);
  const [meetingLink, setMeetingLink] = useState('');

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

  const updateStatus = async (id, status, link = '') => {
    try {
      await api.patch(`/mentors/bookings/${id}/status`, {
        status,
        ...(link ? { meetingLink: link } : {}),
      });
      toast.success(`Booking marked as ${status}.`);
      setAcceptModal(null);
      setMeetingLink('');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  return (
    <DashboardLayout title="Bookings & Sessions" subtitle="Accept requests, share session links, and mark sessions completed">
      {loading ? (
        <LoadingSpinner />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No booking requests yet"
          description="When students book your services, they will appear here."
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
                  <Badge tone="slate">Payment: {b.paymentStatus}</Badge>
                </div>
                <h3 className="font-bold text-navy-900">{b.serviceTitle}</h3>
                <p className="text-sm text-charcoal-600">
                  Student: <strong>{b.student?.fullName}</strong> ({b.student?.email}) · {b.date} (
                  {b.timeSlot}) · {b.price === 0 ? 'Free' : `₹${b.price}`}
                </p>
                {b.notes && <p className="text-xs text-charcoal-500 mt-1">Notes: {b.notes}</p>}
              </div>

              <div className="flex flex-wrap gap-2">
                {b.status === 'pending' && (
                  <>
                    <Button variant="gold" size="sm" onClick={() => setAcceptModal(b)}>
                      <Check className="w-4 h-4" /> Accept
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => updateStatus(b._id, 'rejected')}>
                      <X className="w-4 h-4" /> Reject
                    </Button>
                  </>
                )}
                {b.status === 'confirmed' && (
                  <Button variant="primary" size="sm" onClick={() => updateStatus(b._id, 'completed')}>
                    <CheckCircle2 className="w-4 h-4" /> Mark Completed
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(acceptModal)}
        onClose={() => setAcceptModal(null)}
        title="Confirm Booking Request"
      >
        <div className="space-y-4">
          <p className="text-sm text-charcoal-700">
            Accepting <strong>{acceptModal?.serviceTitle}</strong> for{' '}
            <strong>{acceptModal?.student?.fullName}</strong> on {acceptModal?.date}.
          </p>
          <Input
            label="Meeting / Video Call Link (Optional)"
            value={meetingLink}
            onChange={(e) => setMeetingLink(e.target.value)}
            placeholder="https://meet.google.com/..."
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setAcceptModal(null)}>
              Cancel
            </Button>
            <Button
              variant="gold"
              onClick={() => updateStatus(acceptModal._id, 'confirmed', meetingLink)}
            >
              Confirm Session
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default MentorBookingsPage;
