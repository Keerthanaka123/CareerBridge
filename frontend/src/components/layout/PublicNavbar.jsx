import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, X } from 'lucide-react';
import Button from '../common/Button';
import { useAuth } from '../../hooks/useAuth';

const PublicNavbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'mentor'
      ? '/mentor/dashboard'
      : '/student/dashboard';

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Learning Academy', to: '/academy' },
    { label: 'Practice Zone', to: '/practice' },
    { label: 'Mock Tests', to: '/mock-tests' },
    { label: 'Mentorship', to: '/mentors' },
    { label: 'Donations', to: '/donations' },
    { label: 'About Us', to: '/#about' },
  ];

  const handleLinkClick = (to) => {
    setMobileOpen(false);
    if (to.startsWith('/#')) {
      const id = to.slice(2);
      if (window.location.pathname !== '/') {
        navigate('/');
        setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 150);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur-md border-b border-gold-500/20 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl gold-gradient flex items-center justify-center text-navy-950 shadow-gold">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-serif font-bold text-lg tracking-wide text-white">
              Career<span className="text-gold-400">Bridge</span>
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-ivory-200">
          {navLinks.map((item) =>
            item.to.startsWith('/#') ? (
              <button
                key={item.label}
                onClick={() => handleLinkClick(item.to)}
                className="hover:text-gold-400 transition-colors"
              >
                {item.label}
              </button>
            ) : (
              <Link key={item.label} to={item.to} className="hover:text-gold-400 transition-colors">
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <Button variant="gold" size="sm" onClick={() => navigate(dashboardPath)}>
              Go to Dashboard
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="text-ivory-100 hover:bg-white/10"
                onClick={() => navigate('/login')}
              >
                Login
              </Button>
              <Button variant="gold" size="sm" onClick={() => navigate('/signup')}>
                Sign Up
              </Button>
            </>
          )}
        </div>

        <button
          className="lg:hidden p-2 rounded-lg text-ivory-100 hover:bg-white/10"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-navy-900 border-t border-white/10 px-4 py-4 space-y-3">
          {navLinks.map((item) =>
            item.to.startsWith('/#') ? (
              <button
                key={item.label}
                onClick={() => handleLinkClick(item.to)}
                className="block w-full text-left py-2 text-sm text-ivory-200 hover:text-gold-400"
              >
                {item.label}
              </button>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm text-ivory-200 hover:text-gold-400"
              >
                {item.label}
              </Link>
            )
          )}
          <div className="pt-3 border-t border-white/10 flex gap-3">
            {isAuthenticated ? (
              <Button variant="gold" className="w-full" onClick={() => navigate(dashboardPath)}>
                Dashboard
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="w-full border-white/30 text-white"
                  onClick={() => navigate('/login')}
                >
                  Login
                </Button>
                <Button variant="gold" className="w-full" onClick={() => navigate('/signup')}>
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default PublicNavbar;
