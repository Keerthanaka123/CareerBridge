import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Calendar, Clock, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Navbar from '../../components/layout/Navbar';
import {
  Card,
  Badge,
  Button,
  Modal,
  Select,
  Textarea,
  LoadingSpinner,
  EmptyState,
} from '../../components/common/UI';
import api, { getBackendOrigin } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function Wrapper({ title, children }) {
  const { user } = useAuth();
  if (user) return <DashboardLayout title={title}>{children}</DashboardLayout>;
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}

export default function MentorsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', category: '', maxPrice: '', minRating: '' });

  // Booking Modal State
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [mentorReviews, setMentorReviews] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [notes, setNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const loadMentors = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/mentors/discover', {
        params: {
          ...(filters.search ? { search: filters.search } : {}),
          ...(filters.category ? { category: filters.category } : {}),
          ...(filters.maxPrice ? { maxPrice: filters.maxPrice } : {}),
          ...(filters.minRating ? { minRating: filters.minRating } : {}),
        },
      });
      setMentors(data.mentors || []);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadMentors();
  }, [loadMentors]);

  const openMentorProfile = async (mentorId) => {
    try {
      const { data } = await api.get(`/mentors/public/${mentorId}`);
      setSelectedMentor(data.mentor);
      setMentorReviews(data.reviews || []);
      setSelectedServiceId(data.mentor.services?.[0]?._id || '');
      setSelectedSlotId(data.mentor.availableSlots?.[0]?._id || '');
      setNotes('');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to load mentor profile.', 'error');
    }
  };

  const handleConfirmBooking = async () => {
    if (!user) {
      showToast('Please log in as a student to book a mentor session.', 'info');
      navigate('/login');
      return;
    }
    if (user.role !== 'student') {
      showToast('Only student accounts can book mentor sessions.', 'error');
      return;
    }
    if (!selectedServiceId || !selectedSlotId) {
      showToast('Please select a service and an available time slot.', 'error');
      return;
    }

    setBookingLoading(true);
    try {
      const { data } = await api.post('/bookings', {
        mentorProfileId: selectedMentor._id,
        serviceId: selectedServiceId,
        slotId: selectedSlotId,
        notes,
      });

      setSelectedMentor(null);
      if (data.requiresPayment) {
        showToast('Slot reserved! Complete payment to confirm your booking.', 'info');
        navigate(`/student/payments?type=mentor_booking&ref=${data.booking._id}`);
      } else {
        showToast(data.message, 'success');
        navigate('/student/bookings');
      }
      loadMentors();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Booking failed.', 'error');
    } finally {
      setBookingLoading(false);
    }
  };

  const activeService = selectedMentor?.services?.find((s) => s._id === selectedServiceId);

  return (
    <Wrapper title="Find Mentors">
      <div className="space-y-6">
        <Card className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search name, company, skill..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E2D9C8] text-sm"
            />
          </div>
          <Select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="">All Service Categories</option>
            <option value="Mock Interview">Mock Interview</option>
            <option value="Resume Review">Resume Review</option>
            <option value="Career Guidance">Career Guidance</option>
            <option value="DSA Coaching">DSA Coaching</option>
            <option value="Technical Mentoring">Technical Mentoring</option>
          </Select>
          <Select
            value={filters.maxPrice}
            onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
          >
            <option value="">Any Price</option>
            <option value="0">Free Sessions</option>
            <option value="200">Under ₹200</option>
            <option value="300">Under ₹300</option>
            <option value="500">Under ₹500</option>
          </Select>
          <Select
            value={filters.minRating}
            onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}
          >
            <option value="">Any Rating</option>
            <option value="4">4.0★ & above</option>
            <option value="4.5">4.5★ & above</option>
          </Select>
        </Card>

        {loading ? (
          <LoadingSpinner />
        ) : mentors.length === 0 ? (
          <EmptyState
            title="No approved mentors matched your filters"
            description="Try broadening your search or clearing price/rating filters."
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {mentors.map((m) => {
              const avatarUrl = m.profilePicture ? `${getBackendOrigin()}${m.profilePicture}` : null;
              return (
                <Card key={m._id} hover className="flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={m.fullName}
                          className="w-14 h-14 rounded-full object-cover border border-[#C59B27]"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-[#0B1D3A] text-[#DFB94A] flex items-center justify-center font-bold text-xl shrink-0">
                          {m.fullName?.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold text-[#0B1D3A] truncate">{m.fullName}</h3>
                        <p className="text-xs text-slate-600 truncate">{m.professionalTitle}</p>
                        <p className="text-xs text-slate-500">
                          {m.company} • {m.experienceYears} yrs exp
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {(m.expertise || []).slice(0, 3).map((e, i) => (
                        <Badge key={i} tone="navy">
                          {e}
                        </Badge>
                      ))}
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2">{m.bio}</p>
                  </div>

                  <div className="pt-3 border-t border-[#F4EFE6] space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-[#0B1D3A]">
                        <Star className="w-3.5 h-3.5 fill-[#DFB94A] text-[#DFB94A]" />
                        {m.ratingAverage || 'New'} ({m.ratingCount})
                      </span>
                      <span className="font-semibold text-[#946F0E]">
                        {m.startingPrice === 0 ? 'Free Intro' : `From ₹${m.startingPrice}`}
                      </span>
                      <span className="text-emerald-700 font-medium">
                        {m.openSlotsCount} open slot{m.openSlotsCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <Button className="w-full" size="sm" onClick={() => openMentorProfile(m._id)}>
                      View Profile & Book
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Mentor Profile & Booking Modal */}
      <Modal
        isOpen={Boolean(selectedMentor)}
        onClose={() => setSelectedMentor(null)}
        title={selectedMentor ? `Book Session with ${selectedMentor.fullName}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedMentor && (
          <div className="space-y-6">
            <div>
              <p className="text-sm font-semibold text-[#946F0E]">
                {selectedMentor.professionalTitle} • {selectedMentor.company}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedMentor.qualifications} • {selectedMentor.experienceYears} years experience
              </p>
              <p className="text-sm text-slate-700 mt-3">{selectedMentor.bio}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-[#0B1D3A]">1. Select a Service</label>
              {selectedMentor.services?.length ? (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {selectedMentor.services.map((s) => (
                    <button
                      key={s._id}
                      type="button"
                      onClick={() => setSelectedServiceId(s._id)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        selectedServiceId === s._id
                          ? 'border-[#C59B27] bg-[#FAF7F2] ring-2 ring-[#C59B27]/30'
                          : 'border-[#E2D9C8]'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <p className="font-bold text-xs text-[#0B1D3A]">{s.title}</p>
                        <Badge tone="gold">{s.price === 0 ? 'Free' : `₹${s.price}`}</Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {s.durationMinutes} mins • {s.category}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">This mentor has not added services yet.</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-[#0B1D3A]">2. Choose an Available Slot</label>
              {selectedMentor.availableSlots?.length ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {selectedMentor.availableSlots.map((sl) => (
                    <button
                      key={sl._id}
                      type="button"
                      onClick={() => setSelectedSlotId(sl._id)}
                      className={`p-2.5 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                        selectedSlotId === sl._id
                          ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                          : 'bg-white border-[#E2D9C8]'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {sl.date}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5 opacity-85">
                        <Clock className="w-3 h-3" /> {sl.startTime} – {sl.endTime}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-amber-700">No open slots currently available.</p>
              )}
            </div>

            <Textarea
              label="3. Session Notes / Agenda (Optional)"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Share topics you want to focus on..."
            />

            {activeService && (
              <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0] flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0B1D3A]">Session Total</span>
                <span className="text-lg font-bold text-[#0B1D3A]">
                  {activeService.price === 0 ? 'Free' : `₹${activeService.price}`}
                </span>
              </div>
            )}

            <Button
              variant="gold"
              className="w-full"
              loading={bookingLoading}
              disabled={!selectedServiceId || !selectedSlotId}
              onClick={handleConfirmBooking}
            >
              <CheckCircle2 className="w-4 h-4" />
              {activeService?.price > 0 ? 'Reserve Slot & Proceed to Payment' : 'Confirm Free Booking'}
            </Button>

            {mentorReviews.length > 0 && (
              <div className="pt-4 border-t border-[#E8DFD0] space-y-2">
                <h4 className="text-sm font-bold text-[#0B1D3A]">Verified Student Reviews</h4>
                {mentorReviews.slice(0, 3).map((r) => (
                  <div key={r._id} className="p-3 rounded-xl bg-[#FAF7F2]/60 text-xs">
                    <div className="flex justify-between font-semibold text-[#0B1D3A]">
                      <span>{r.student?.fullName}</span>
                      <span>★ {r.rating}/5</span>
                    </div>
                    <p className="text-slate-600 mt-1">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </Wrapper>
  );
}
