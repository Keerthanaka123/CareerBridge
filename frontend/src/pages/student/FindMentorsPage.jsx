import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, Star, Calendar, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import MentorCard from '../../components/cards/MentorCard';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const FindMentorsPage = ({ publicMode = false }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');

  // Booking Modal State
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [mentorDetails, setMentorDetails] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadMentors = () => {
    setLoading(true);
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (category !== 'All') params.category = category;
    if (maxPrice !== '') params.maxPrice = maxPrice;
    if (minRating !== '') params.minRating = minRating;

    api
      .get('/mentors', { params })
      .then((res) => setMentors(res.data.mentors || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMentors();
  }, [search, category, maxPrice, minRating]);

  const openBookingModal = async (mentor) => {
    if (!isAuthenticated) {
      toast.info('Please log in as a Student to book a mentor session.');
      navigate('/login');
      return;
    }
    if (user?.role !== 'student') {
      toast.info('Only student accounts can book mentor sessions.');
      return;
    }

    setSelectedMentor(mentor);
    setSelectedSlot('');
    setBookingDate('');
    setNotes('');
    try {
      const res = await api.get(`/mentors/${mentor._id}`);
      setMentorDetails(res.data);
      const firstSvc = (res.data.mentor?.services || []).find((s) => s.isActive);
      setSelectedServiceId(firstSvc?._id || '');
    } catch {
      toast.error('Unable to load mentor availability.');
    }
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedServiceId || !bookingDate || !selectedSlot) {
      toast.error('Please select a service, date, and available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/mentors/bookings', {
        mentorProfileId: selectedMentor._id,
        serviceId: selectedServiceId,
        date: bookingDate,
        timeSlot: selectedSlot,
        notes,
      });

      const { requiresPayment, booking } = res.data;
      if (!requiresPayment) {
        toast.success('Free session booked! Awaiting mentor confirmation.');
        setSelectedMentor(null);
        navigate('/student/bookings');
        return;
      }

      // Proceed to Razorpay Payment
      const orderRes = await api.post('/payments/create-order', {
        purpose: 'mentor_service',
        referenceId: booking._id,
        idempotencyKey: `bk-${booking._id}`,
      });

      const { keyId, order, payment } = orderRes.data;
      if (!window.Razorpay) {
        toast.error('Razorpay Checkout script failed to load.');
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'CareerBridge Mentorship',
        description: `${booking.serviceTitle} with ${selectedMentor.user?.fullName}`,
        order_id: order.id,
        prefill: { name: user?.fullName, email: user?.email, contact: user?.phone },
        theme: { color: '#0B1D3A' },
        handler: async (response) => {
          await api.post('/payments/verify', response);
          toast.success('Payment confirmed and session booked!');
          setSelectedMentor(null);
          navigate('/student/bookings');
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/cancel', {
              paymentId: payment._id,
              status: 'cancelled',
              reason: 'User closed checkout before paying',
            });
            toast.info('Payment cancelled. The slot has been released.');
          },
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeServices = (mentorDetails?.mentor?.services || []).filter((s) => s.isActive);
  const selectedService = activeServices.find((s) => s._id === selectedServiceId);
  const takenSet = new Set(
    (mentorDetails?.bookedSlots || [])
      .filter((b) => b.date === bookingDate)
      .map((b) => b.timeSlot)
  );
  const availableSlots = (mentorDetails?.mentor?.availabilitySlots || []).filter((s) => s.isAvailable);

  const content = (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, skill, company..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-ivory-300 bg-white text-sm"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-ivory-300 bg-white text-sm"
        >
          <option value="All">All Service Categories</option>
          <option value="Mock Interview">Mock Interview</option>
          <option value="Resume Review">Resume Review</option>
          <option value="Career Guidance">Career Guidance</option>
          <option value="1-on-1 Mentoring">1-on-1 Mentoring</option>
          <option value="Technical Prep">Technical Prep</option>
        </select>
        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-ivory-300 bg-white text-sm"
        >
          <option value="">Any Price</option>
          <option value="0">Free Only</option>
          <option value="300">Up to ₹300</option>
          <option value="500">Up to ₹500</option>
          <option value="1000">Up to ₹1000</option>
        </select>
        <select
          value={minRating}
          onChange={(e) => setMinRating(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-ivory-300 bg-white text-sm"
        >
          <option value="">Any Rating</option>
          <option value="4">4.0+ Stars</option>
          <option value="4.5">4.5+ Stars</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Finding approved mentors..." />
      ) : mentors.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No approved mentors matched your filters"
          description="Try broadening your price, rating, or search filters."
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentors.map((m) => (
            <MentorCard key={m._id} mentor={m} onBook={openBookingModal} />
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedMentor)}
        onClose={() => setSelectedMentor(null)}
        title={`Book Session with ${selectedMentor?.user?.fullName || ''}`}
        maxWidth="max-w-2xl"
      >
        {mentorDetails && (
          <form onSubmit={handleConfirmBooking} className="space-y-5">
            <div>
              <p className="text-sm text-charcoal-600">{mentorDetails.mentor.bio}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-2">
                1. Select a Service
              </label>
              <div className="space-y-2">
                {activeServices.map((svc) => (
                  <button
                    type="button"
                    key={svc._id}
                    onClick={() => setSelectedServiceId(svc._id)}
                    className={`w-full text-left p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                      selectedServiceId === svc._id
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-ivory-50 text-navy-900 border-ivory-300'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold">{svc.title}</p>
                      <p
                        className={`text-xs ${
                          selectedServiceId === svc._id ? 'text-ivory-200' : 'text-charcoal-500'
                        }`}
                      >
                        {svc.category} · {svc.durationMinutes} mins
                      </p>
                    </div>
                    <Badge tone="gold">{svc.price === 0 ? 'Free' : `₹${svc.price}`}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                  2. Choose Date
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={bookingDate}
                  onChange={(e) => {
                    setBookingDate(e.target.value);
                    setSelectedSlot('');
                  }}
                  required
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                  3. Select Time Slot
                </label>
                {availableSlots.length === 0 ? (
                  <p className="text-xs text-rose-600 py-2">No slots configured by mentor yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availableSlots.map((slot) => {
                      const label = `${slot.dayOfWeek.slice(0, 3)} ${slot.startTime}-${slot.endTime}`;
                      const isTaken = bookingDate && takenSet.has(label);
                      return (
                        <button
                          type="button"
                          key={slot._id || label}
                          disabled={Boolean(isTaken)}
                          onClick={() => setSelectedSlot(label)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                            isTaken
                              ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                              : selectedSlot === label
                              ? 'bg-gold-500 text-navy-950 border-gold-500'
                              : 'bg-white text-navy-900 border-ivory-300'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                Notes / Topics You Want to Discuss
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share your target role, resume link, or focus areas..."
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm"
              />
            </div>

            {(mentorDetails.reviews || []).length > 0 && (
              <div className="pt-3 border-t border-ivory-200">
                <p className="text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-2">
                  Verified Student Reviews
                </p>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {mentorDetails.reviews.map((rev) => (
                    <div key={rev._id} className="p-2.5 rounded-lg bg-ivory-50 text-xs">
                      <span className="font-bold text-navy-900">{rev.student?.fullName}</span> ·{' '}
                      <span className="text-gold-600 font-semibold">{rev.rating}★</span>
                      <p className="text-charcoal-600 mt-0.5">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-ivory-200">
              <div className="text-sm">
                <span className="text-charcoal-500">Total Payable: </span>
                <span className="font-bold text-navy-900 text-base">
                  {selectedService ? (selectedService.price === 0 ? 'Free' : `₹${selectedService.price}`) : '—'}
                </span>
              </div>
              <Button type="submit" variant="gold" loading={submitting}>
                <Calendar className="w-4 h-4" />
                {selectedService?.price > 0 ? 'Confirm & Pay' : 'Confirm Free Booking'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );

  if (publicMode || !isAuthenticated || user?.role !== 'student') {
    return (
      <div className="min-h-screen flex flex-col bg-ivory-100">
        <PublicNavbar />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8">
            <h1 className="font-serif text-3xl font-bold text-navy-900">Find Verified Mentors</h1>
            <p className="text-charcoal-600 mt-1">
              Connect with experienced industry professionals for mock interviews, resume reviews, and career guidance.
            </p>
          </div>
          {content}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <DashboardLayout
      title="Find Mentors"
      subtitle="Browse admin-verified industry mentors and book 1-on-1 sessions"
    >
      {content}
    </DashboardLayout>
  );
};

export default FindMentorsPage;
