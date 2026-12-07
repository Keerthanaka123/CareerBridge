import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Brain,
  ClipboardCheck,
  Users,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Mail,
  Send,
  Sparkles,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import ModuleCard from '../../components/cards/ModuleCard';
import MentorCard from '../../components/cards/MentorCard';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const FAQS = [
  {
    q: 'Is CareerBridge free for students?',
    a: 'Core Learning Academy modules, downloadable PDF study notes, Practice Zone MCQs, Puzzle Zone, and selected Mock Tests are completely free. Optional premium modules, assessments, and 1-on-1 paid mentor sessions use transparent Razorpay checkout.',
  },
  {
    q: 'How do I book a mentor session?',
    a: 'Sign up as a Student, browse approved industry mentors in Find Mentors, select a service and available date/time slot, and confirm your booking.',
  },
  {
    q: 'How do mentors join CareerBridge?',
    a: 'Register with the Mentor role, complete your professional profile, expertise, services, and availability slots. Once verified and approved by an administrator, your profile appears to students.',
  },
  {
    q: 'Are mock tests timed and scored automatically?',
    a: 'Yes! Mock tests feature a live countdown timer, question navigation palette, mark-for-review, automatic submission on expiry, and server-side scoring with topic-wise improvement suggestions.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Ananya Verma',
    role: 'Placed at FinTech Systems (B.E. ISE)',
    quote:
      'The Aptitude shortcuts, PDF cheat sheets, and mock interview with Priya helped me clear all three placement rounds with confidence.',
  },
  {
    name: 'Karthik Reddy',
    role: 'Software Developer Trainee',
    quote:
      'Practising daily puzzles and timed DSA quizzes showed me exactly which topics were my weak spots before campus drives started.',
  },
  {
    name: 'Meghna Nair',
    role: 'Associate Analyst',
    quote:
      'Getting an ATS resume review from an actual hiring strategist completely transformed my response rate.',
  },
];

const LandingPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [modules, setModules] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  useEffect(() => {
    api
      .get('/academy/modules')
      .then((res) => setModules((res.data.modules || []).slice(0, 3)))
      .catch(() => {});
    api
      .get('/mentors')
      .then((res) => setMentors((res.data.mentors || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      toast.error('Please fill in your name, email, and message.');
      return;
    }
    toast.success('Thank you for reaching out! Our team will respond via email shortly.');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory-100">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="navy-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(circle_at_top_right,#D4AF37,transparent_50%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative z-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge tone="gold" className="bg-gold-400/20 text-gold-300 border-gold-400/40">
              <Sparkles className="w-3.5 h-3.5" /> Learn. Practise. Assess. Connect. Grow.
            </Badge>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-white">
              Your Career. <span className="text-gold-400">Your Bridge.</span> Your Future.
            </h1>
            <p className="text-lg text-ivory-200 max-w-2xl leading-relaxed">
              Learn new skills, practise smarter, assess your abilities and connect with mentors to prepare for your career.
            </p>
            <div className="flex flex-wrap gap-3.5 pt-2">
              <Button variant="gold" size="lg" onClick={() => navigate('/signup')}>
                <span>Get Started</span>
                <ArrowRight className="w-5 h-5" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-white/30 text-white hover:bg-white/10"
                onClick={() => navigate('/academy')}
              >
                Explore Learning
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-gold-400/50 text-gold-300 hover:bg-gold-400/10"
                onClick={() => navigate('/mock-tests')}
              >
                Take an Assessment
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-md border border-gold-400/25 rounded-3xl p-6 space-y-4 shadow-2xl">
              <p className="text-xs uppercase tracking-widest text-gold-300 font-semibold">
                All-in-One Placement Ecosystem
              </p>
              <div className="grid grid-cols-2 gap-3.5">
                {[
                  { icon: BookOpen, label: 'Learning Academy', sub: '8 Career Categories & PDFs' },
                  { icon: Brain, label: 'Practice & Puzzles', sub: 'Topic MCQs & Daily Riddles' },
                  { icon: ClipboardCheck, label: 'Mock Assessments', sub: 'Timed Tests & Analytics' },
                  { icon: Users, label: 'Verified Mentors', sub: 'Mock Interviews & Reviews' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-4 rounded-2xl bg-navy-950/60 border border-white/10"
                  >
                    <item.icon className="w-6 h-6 text-gold-400 mb-2" />
                    <p className="text-sm font-bold text-white">{item.label}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{item.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About CareerBridge */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <Badge tone="gold">About CareerBridge</Badge>
            <h2 className="font-serif text-3xl font-bold text-navy-900 mt-3 mb-4">
              Built to Bridge Campus Learning and Industry Readiness
            </h2>
            <p className="text-charcoal-700 leading-relaxed mb-4">
              CareerBridge brings structured study notes, real downloadable PDF handbooks, topic-wise MCQ drills, logical puzzles, timed placement mock tests, performance analytics, and 1-on-1 verified mentorship together in one cohesive platform.
            </p>
            <div className="space-y-2.5 text-sm text-navy-900 font-medium">
              {[
                'Structured 8-category curriculum with progress tracking',
                'Server-verified mock tests with topic-wise strength diagnostics',
                'Approved industry mentors with transparent pricing & verified reviews',
              ].map((pt) => (
                <p key={pt} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-gold-500 shrink-0" />
                  <span>{pt}</span>
                </p>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-navy-900 text-white border-none">
              <BookOpen className="w-7 h-7 text-gold-400 mb-3" />
              <h3 className="font-bold text-lg">Learn Deeply</h3>
              <p className="text-xs text-slate-300 mt-1">
                Detailed explanations, formulas, code examples, and downloadable PDF notes.
              </p>
            </Card>
            <Card>
              <Brain className="w-7 h-7 text-navy-900 mb-3" />
              <h3 className="font-bold text-lg text-navy-900">Practise Daily</h3>
              <p className="text-xs text-charcoal-500 mt-1">
                Easy, Medium & Hard MCQs plus daily brain teasers and coding puzzles.
              </p>
            </Card>
            <Card>
              <ClipboardCheck className="w-7 h-7 text-gold-600 mb-3" />
              <h3 className="font-bold text-lg text-navy-900">Assess Skills</h3>
              <p className="text-xs text-charcoal-500 mt-1">
                Timed placement simulations with instant scorecards and weak-topic insights.
              </p>
            </Card>
            <Card className="bg-ivory-200 border-ivory-300">
              <Award className="w-7 h-7 text-navy-900 mb-3" />
              <h3 className="font-bold text-lg text-navy-900">Connect & Grow</h3>
              <p className="text-xs text-charcoal-700 mt-1">
                Book resume reviews, mock interviews, and 1-on-1 career guidance.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Learning Modules & Popular Courses */}
      <section className="bg-white py-16 border-y border-ivory-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <Badge tone="navy">Learning Academy</Badge>
              <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2">
                Popular Learning Modules
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate('/academy')}>
              Browse All Modules <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {modules.map((mod) => (
              <ModuleCard
                key={mod._id}
                module={mod}
                onOpen={() => navigate('/academy')}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Practice, Assessments & Mentorship Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <Badge tone="gold">Practice & Mentorship</Badge>
          <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2">
            Sharpen Your Skills & Learn from Practitioners
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <Card hover>
            <Brain className="w-8 h-8 text-gold-500 mb-3" />
            <h3 className="text-lg font-bold text-navy-900">Practice Zone & Puzzles</h3>
            <p className="text-sm text-charcoal-500 mt-2 mb-4">
              Topic-wise MCQs, random challenges, and daily logic/coding puzzles with step-by-step explanations.
            </p>
            <Button variant="ivory" size="sm" onClick={() => navigate('/practice')}>
              Start Practising
            </Button>
          </Card>
          <Card hover>
            <ClipboardCheck className="w-8 h-8 text-navy-900 mb-3" />
            <h3 className="text-lg font-bold text-navy-900">Placement Mock Tests</h3>
            <p className="text-sm text-charcoal-500 mt-2 mb-4">
              Real exam interface with timer, question navigator, mark-for-review, and topic analytics.
            </p>
            <Button variant="ivory" size="sm" onClick={() => navigate('/mock-tests')}>
              Explore Mock Tests
            </Button>
          </Card>
          <Card hover>
            <Users className="w-8 h-8 text-gold-600 mb-3" />
            <h3 className="text-lg font-bold text-navy-900">1-on-1 Mentorship</h3>
            <p className="text-sm text-charcoal-500 mt-2 mb-4">
              Book mock interviews, ATS resume reviews, and personalized career guidance with verified mentors.
            </p>
            <Button variant="ivory" size="sm" onClick={() => navigate('/mentors')}>
              Meet Mentors
            </Button>
          </Card>
        </div>
      </section>

      {/* Featured Mentors */}
      {mentors.length > 0 && (
        <section className="bg-ivory-200/50 py-16 border-y border-ivory-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <Badge tone="gold">Mentorship</Badge>
                <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2">
                  Featured Industry Mentors
                </h2>
              </div>
              <Button variant="outline" onClick={() => navigate('/mentors')}>
                View All Mentors <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {mentors.map((m) => (
                <MentorCard key={m._id} mentor={m} onBook={() => navigate('/mentors')} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Student Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <Badge tone="navy">Student Stories</Badge>
          <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2">
            Trusted by Aspiring Graduates
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <Card key={t.name} className="bg-white">
              <p className="text-sm text-charcoal-700 italic leading-relaxed mb-4">“{t.quote}”</p>
              <p className="font-bold text-navy-900 text-sm">{t.name}</p>
              <p className="text-xs text-gold-600 font-medium">{t.role}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQs & Contact */}
      <section className="bg-white py-16 border-t border-ivory-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12">
          <div>
            <Badge tone="navy">FAQs</Badge>
            <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2 mb-6">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => (
                <div
                  key={item.q}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between font-semibold text-sm text-navy-900"
                  >
                    <span>{item.q}</span>
                    {openFaq === idx ? (
                      <ChevronUp className="w-4 h-4 text-gold-600 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-charcoal-500 shrink-0" />
                    )}
                  </button>
                  {openFaq === idx && (
                    <div className="px-4 pb-4 text-sm text-charcoal-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <Badge tone="gold">Contact Us</Badge>
            <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2 mb-6">
              Have Questions? Write to Us
            </h2>
            <Card className="bg-ivory-50">
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-navy-900 mb-1">Your Name</label>
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-navy-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-900 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-navy-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-900 mb-1">Message</label>
                  <textarea
                    rows={4}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="How can CareerBridge help you?"
                    className="w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-navy-800"
                  />
                </div>
                <Button type="submit" variant="primary" className="w-full">
                  <Mail className="w-4 h-4" /> Send Inquiry <Send className="w-4 h-4" />
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
