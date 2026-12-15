import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Users,
  Sparkles,
  Star,
  ArrowRight,
  ChevronDown,
  Mail,
  Send,
  ShieldCheck,
  Award,
  Clock,
  HeartHandshake,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import { Button, Card, Input, Textarea, Badge } from '../../components/common/UI';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const FAQS = [
  {
    q: 'How do I get started as a student on CareerBridge?',
    a: 'Click Sign Up, create a Student account with your details, and log in to access your personalized dashboard, Learning Academy, Practice Zone, Puzzles, Mock Tests, and Mentor Discovery.',
  },
  {
    q: 'Can I download study notes as PDFs?',
    a: 'Yes! Each Learning Academy module includes downloadable PDF study notes uploaded by our instructors, which are also tracked in your My Downloads tab.',
  },
  {
    q: 'How are mentors verified on CareerBridge?',
    a: 'Every mentor profile remains in pending status until an administrator reviews their qualifications and experience and approves them for student bookings.',
  },
  {
    q: 'Are payments on CareerBridge secure?',
    a: 'Yes. All payments and student-sponsorship donations use Razorpay with server-side order creation and HMAC signature verification. Card details are never stored on our servers.',
  },
];

export default function LandingPage() {
  const { showToast } = useToast();
  const [landingData, setLandingData] = useState({
    categories: [],
    featuredModules: [],
    featuredMentors: [],
    testimonials: [],
  });
  const [openFaq, setOpenFaq] = useState(0);
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [sendingContact, setSendingContact] = useState(false);

  useEffect(() => {
    api
      .get('/public/landing')
      .then(({ data }) => setLandingData(data))
      .catch(() => {});
  }, []);

  const submitContact = async (e) => {
    e.preventDefault();
    setSendingContact(true);
    try {
      const { data } = await api.post('/public/contact', contact);
      showToast(data.message, 'success');
      setContact({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not send inquiry.', 'error');
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="cb-navy-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#DFB94A_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#DFB94A]/40 text-xs font-semibold text-[#DFB94A] tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                Learn. Practise. Assess. Connect. Grow.
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-white">
                Your Career. <span className="text-[#DFB94A]">Your Bridge.</span> Your Future.
              </h1>
              <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                Learn new skills, practise smarter, assess your abilities and connect with mentors to
                prepare for your career.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/register">
                  <Button variant="gold" size="lg">
                    Get Started <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/academy">
                  <Button
                    variant="outline"
                    size="lg"
                    className="!bg-white/10 !text-white !border-white/25 hover:!bg-white/20"
                  >
                    Explore Learning
                  </Button>
                </Link>
                <Link to="/mock-tests">
                  <Button
                    variant="outline"
                    size="lg"
                    className="!bg-transparent !text-[#DFB94A] !border-[#DFB94A]/50 hover:!bg-[#DFB94A]/10"
                  >
                    Take an Assessment
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white/10 border border-white/15 backdrop-blur-md p-6 space-y-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#DFB94A] font-semibold">
                      Integrated Career Ecosystem
                    </p>
                    <p className="text-lg font-bold mt-0.5">Everything in One Portal</p>
                  </div>
                  <Award className="w-8 h-8 text-[#DFB94A]" />
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <BookOpen className="w-5 h-5 text-[#DFB94A] mb-2" />
                    <p className="font-semibold">8 Learning Tracks</p>
                    <p className="text-xs text-slate-300 mt-0.5">Structured lessons & PDFs</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <CheckCircle2 className="w-5 h-5 text-[#DFB94A] mb-2" />
                    <p className="font-semibold">Practice & Puzzles</p>
                    <p className="text-xs text-slate-300 mt-0.5">Instant MCQ explanations</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <ClipboardCheck className="w-5 h-5 text-[#DFB94A] mb-2" />
                    <p className="font-semibold">Timed Mock Tests</p>
                    <p className="text-xs text-slate-300 mt-0.5">Topic-wise diagnostics</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <Users className="w-5 h-5 text-[#DFB94A] mb-2" />
                    <p className="font-semibold">1-on-1 Mentors</p>
                    <p className="text-xs text-slate-300 mt-0.5">Verified industry experts</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT CAREERBRIDGE */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <Badge tone="gold">About CareerBridge</Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0B1D3A] mt-3">
            Built to Bridge Campus Learning and Career Readiness
          </h2>
          <p className="text-slate-600 mt-3 leading-relaxed">
            CareerBridge brings together structured study notes, adaptive quizzes, logic puzzles,
            placement-grade mock exams, performance analytics, AI doubt support, and verified human
            mentors inside one cohesive workspace.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card hover>
            <div className="w-11 h-11 rounded-xl bg-[#0B1D3A]/10 text-[#0B1D3A] flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#0B1D3A]">Learn & Download Notes</h3>
            <p className="text-sm text-slate-600 mt-2">
              Read clean lesson explanations with examples, formulas, and downloadable PDF handbooks
              across Aptitude, DSA, Programming, and Interview Prep.
            </p>
          </Card>
          <Card hover>
            <div className="w-11 h-11 rounded-xl bg-[#C59B27]/15 text-[#946F0E] flex items-center justify-center mb-4">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#0B1D3A]">Practise & Assess</h3>
            <p className="text-sm text-slate-600 mt-2">
              Attempt topic-wise quizzes, daily brain puzzles, and timed placement tests with
              server-verified scoring and topic weakness insights.
            </p>
          </Card>
          <Card hover>
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#0B1D3A]">Connect with Mentors</h3>
            <p className="text-sm text-slate-600 mt-2">
              Book verified industry mentors for mock interviews, resume reviews, and career
              guidance with transparent slots and verified student reviews.
            </p>
          </Card>
        </div>
      </section>

      {/* LEARNING MODULES & POPULAR COURSES */}
      <section className="bg-white border-y border-[#E8DFD0] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Badge tone="navy">Learning Academy</Badge>
              <h2 className="text-3xl font-bold text-[#0B1D3A] mt-2">Popular Learning Modules</h2>
            </div>
            <Link to="/academy" className="text-sm font-semibold text-[#946F0E] hover:underline flex items-center gap-1">
              Browse all modules <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {landingData.featuredModules.map((mod) => (
              <Card key={mod._id} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <Badge tone="gold">{mod.category?.name || 'Module'}</Badge>
                    <span className="text-xs font-medium text-slate-500">{mod.difficulty}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1D3A]">{mod.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3">{mod.shortDescription}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#F4EFE6] flex items-center justify-between">
                  <span className="text-xs text-slate-500">{mod.estimatedDurationMinutes} mins</span>
                  <Link
                    to={`/academy/${mod._id}`}
                    className="text-sm font-semibold text-[#0B1D3A] hover:text-[#C59B27] inline-flex items-center gap-1"
                  >
                    Open Module <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PRACTICE, ASSESSMENTS & MENTORSHIP SERVICES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <div className="cb-navy-gradient text-white rounded-3xl p-8 space-y-4">
            <Badge tone="gold">Practice & Assessments</Badge>
            <h3 className="text-2xl sm:text-3xl font-bold">
              Sharpen Accuracy Before Placement Day
            </h3>
            <p className="text-slate-200 text-sm leading-relaxed">
              Switch effortlessly between instant-feedback Practice Quizzes, Daily Logic Puzzles, and
              full-length timed Mock Tests with question navigation and mark-for-review controls.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/practice">
                <Button variant="gold" size="sm">Explore Practice Zone</Button>
              </Link>
              <Link to="/mock-tests">
                <Button variant="outline" size="sm" className="!bg-white/10 !text-white !border-white/25">
                  View Mock Tests
                </Button>
              </Link>
            </div>
          </div>

          <div className="cb-card p-8 space-y-4">
            <Badge tone="navy">Mentorship Services</Badge>
            <h3 className="text-2xl sm:text-3xl font-bold text-[#0B1D3A]">
              1-on-1 Mock Interviews, Resume Reviews & Guidance
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Every mentor on CareerBridge is reviewed and approved by our administration team. Pick
              a service, select an open time slot, pay securely via Razorpay, and leave verified
              feedback after your session.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/mentors">
                <Button variant="primary" size="sm">Find Mentors</Button>
              </Link>
              <Link to="/donate">
                <Button variant="outline" size="sm">
                  <HeartHandshake className="w-4 h-4 text-[#C59B27]" /> Sponsor a Student
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* FEATURED MENTORS */}
        {landingData.featuredMentors.length > 0 && (
          <div>
            <div className="flex items-end justify-between mb-8">
              <div>
                <Badge tone="gold">Featured Mentors</Badge>
                <h2 className="text-3xl font-bold text-[#0B1D3A] mt-2">Learn Directly from Industry Mentors</h2>
              </div>
              <Link to="/mentors" className="text-sm font-semibold text-[#946F0E] hover:underline">
                View all mentors
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {landingData.featuredMentors.map((mentor) => (
                <Card key={mentor._id} hover className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-full bg-[#0B1D3A] text-[#DFB94A] font-bold flex items-center justify-center text-lg shrink-0">
                        {mentor.fullName?.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[#0B1D3A] truncate">{mentor.fullName}</h3>
                        <p className="text-xs text-slate-500 truncate">{mentor.professionalTitle}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 mb-2">
                      {mentor.company} • {mentor.experienceYears} yrs exp
                    </p>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {(mentor.expertise || []).slice(0, 2).map((exp, i) => (
                        <Badge key={i} tone="slate">{exp}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[#F4EFE6] flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B1D3A]">
                      <Star className="w-3.5 h-3.5 fill-[#DFB94A] text-[#DFB94A]" />
                      {mentor.ratingAverage || 'New'}
                    </span>
                    <span className="font-semibold text-[#946F0E]">
                      {mentor.startingPrice === 0 ? 'Free Intro' : `From ₹${mentor.startingPrice}`}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* STUDENT TESTIMONIALS */}
        {landingData.testimonials.length > 0 && (
          <div>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <Badge tone="navy">Verified Feedback</Badge>
              <h2 className="text-3xl font-bold text-[#0B1D3A] mt-2">Student Testimonials</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {landingData.testimonials.map((t) => (
                <Card key={t._id}>
                  <div className="flex items-center gap-1 text-[#DFB94A] mb-3">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-[#DFB94A]" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 italic leading-relaxed">"{t.comment}"</p>
                  <div className="mt-4 pt-3 border-t border-[#F4EFE6] flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-[#0B1D3A]">{t.student?.fullName}</span>
                    <span>{t.serviceTitle}</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* FAQS & CONTACT */}
      <section className="bg-white border-t border-[#E8DFD0] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12">
          <div>
            <Badge tone="gold">FAQs</Badge>
            <h2 className="text-3xl font-bold text-[#0B1D3A] mt-2 mb-6">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {FAQS.map((faq, idx) => (
                <div key={idx} className="rounded-2xl border border-[#E8DFD0] overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between font-semibold text-sm text-[#0B1D3A] bg-[#FAF7F2]/60 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="px-5 py-4 text-sm text-slate-600 bg-white border-t border-[#F4EFE6]">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Card>
            <div className="flex items-center gap-2.5 mb-4">
              <Mail className="w-5 h-5 text-[#C59B27]" />
              <h2 className="text-2xl font-bold text-[#0B1D3A]">Contact CareerBridge</h2>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              Have questions about campus partnerships, mentoring, or platform support? Send us a message.
            </p>
            <form onSubmit={submitContact} className="space-y-4">
              <Input
                label="Your Name"
                required
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
                placeholder="Enter your name"
              />
              <Input
                label="Email Address"
                type="email"
                required
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                placeholder="you@example.com"
              />
              <Input
                label="Subject"
                value={contact.subject}
                onChange={(e) => setContact({ ...contact, subject: e.target.value })}
                placeholder="How can we help?"
              />
              <Textarea
                label="Message"
                rows={3}
                required
                value={contact.message}
                onChange={(e) => setContact({ ...contact, message: e.target.value })}
                placeholder="Write your message..."
              />
              <Button type="submit" loading={sendingContact} className="w-full">
                <Send className="w-4 h-4" /> Send Message
              </Button>
            </form>
          </Card>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#071429] text-slate-300 py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-display text-lg font-bold text-white">
              Career<span className="text-[#DFB94A]">Bridge</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">Learn. Practise. Assess. Connect. Grow.</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <Link to="/academy" className="hover:text-[#DFB94A]">Learning Academy</Link>
            <Link to="/practice" className="hover:text-[#DFB94A]">Practice Zone</Link>
            <Link to="/mock-tests" className="hover:text-[#DFB94A]">Mock Tests</Link>
            <Link to="/mentors" className="hover:text-[#DFB94A]">Mentorship</Link>
            <Link to="/donate" className="hover:text-[#DFB94A]">Sponsor Students</Link>
          </div>
          <p className="text-xs text-slate-500">© {new Date().getFullYear()} CareerBridge Platform</p>
        </div>
      </footer>
    </div>
  );
}
