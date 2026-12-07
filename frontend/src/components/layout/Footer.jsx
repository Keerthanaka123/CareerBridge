import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => (
  <footer className="bg-navy-950 text-ivory-200 border-t border-gold-500/20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
      <div className="md:col-span-1">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-9 h-9 rounded-xl gold-gradient flex items-center justify-center text-navy-950">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-serif text-lg font-bold text-white">
            Career<span className="text-gold-400">Bridge</span>
          </span>
        </div>
        <p className="text-xs text-gold-300 font-medium tracking-wide mb-2">
          Learn. Practise. Assess. Connect. Grow.
        </p>
        <p className="text-sm text-slate-400 leading-relaxed">
          An integrated learning, career assessment, and mentorship platform helping students prepare confidently for placements.
        </p>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Platform</h4>
        <ul className="space-y-2 text-sm text-slate-400">
          <li><Link to="/academy" className="hover:text-gold-400">Learning Academy</Link></li>
          <li><Link to="/practice" className="hover:text-gold-400">Practice Zone</Link></li>
          <li><Link to="/mock-tests" className="hover:text-gold-400">Mock Tests</Link></li>
          <li><Link to="/mentors" className="hover:text-gold-400">Find Mentors</Link></li>
        </ul>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Community</h4>
        <ul className="space-y-2 text-sm text-slate-400">
          <li><Link to="/donations" className="hover:text-gold-400">Sponsor a Student</Link></li>
          <li><Link to="/signup" className="hover:text-gold-400">Become a Mentor</Link></li>
          <li><Link to="/login" className="hover:text-gold-400">Student Login</Link></li>
        </ul>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Contact</h4>
        <ul className="space-y-2.5 text-sm text-slate-400">
          <li className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-gold-400" /> support@careerbridge.in
          </li>
          <li className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-gold-400" /> +91 80 4123 7890
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-gold-400" /> Bengaluru, Karnataka, India
          </li>
        </ul>
      </div>
    </div>
    <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
      © {new Date().getFullYear()} CareerBridge. Built for aspiring students.
    </div>
  </footer>
);

export default Footer;
