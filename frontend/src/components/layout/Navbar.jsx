import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, GraduationCap, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../common/ProtectedRoute';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Learning Academy', to: '/academy' },
    { label: 'Practice Zone', to: '/practice' },
    { label: 'Mock Tests', to: '/mock-tests' },
    { label: 'Mentorship', to: '/mentors' },
    { label: 'About Us', to: '/#about' },
  ];

  const handleNav = (to) => {
    setOpen(false);
    if (to.startsWith('/#')) {
      const id = to.slice(2);
      if (window.location.pathname !== '/') {
        navigate('/');
        setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 150);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    navigate(to);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B1D3A]/95 backdrop-blur-md border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl cb-gold-gradient flex items-center justify-center text-[#0B1D3A] shadow-md">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              Career<span className="text-[#DFB94A]">Bridge</span>
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map((item) => (
            <button
              key={item.label}
              onClick={() => handleNav(item.to)}
              className="text-sm font-medium text-slate-200 hover:text-[#DFB94A] transition cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <Link
              to={getRoleHomePath(user.role)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl cb-gold-gradient text-[#0B1D3A] text-sm font-semibold shadow-sm hover:opacity-95 transition"
            >
              Go to Portal
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-medium text-white hover:bg-white/10 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl cb-gold-gradient text-[#0B1D3A] text-sm font-semibold shadow-sm hover:opacity-95 transition"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
          aria-label="Toggle Menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden bg-[#0B1D3A] border-t border-white/10 px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <button
              key={item.label}
              onClick={() => handleNav(item.to)}
              className="block w-full text-left px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {user ? (
              <Link
                to={getRoleHomePath(user.role)}
                onClick={() => setOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl cb-gold-gradient text-[#0B1D3A] text-sm font-semibold"
              >
                Go to Portal
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-xl border border-white/20 text-sm font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-xl cb-gold-gradient text-[#0B1D3A] text-sm font-semibold"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
