import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  Puzzle,
  ClipboardList,
  BarChart3,
  Users,
  Calendar,
  CreditCard,
  Star,
  Download,
  UserCircle,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  GraduationCap,
  ShieldCheck,
  FileUp,
  HelpCircle,
  HeartHandshake,
  MessageSquare,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const SIDEBAR_MENUS = {
  student: [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Learning Academy', to: '/student/academy', icon: BookOpen },
    { label: 'Practice Zone', to: '/student/practice', icon: CheckSquare },
    { label: 'Puzzle Zone', to: '/student/puzzles', icon: Puzzle },
    { label: 'Mock Tests', to: '/student/mock-tests', icon: ClipboardList },
    { label: 'My Performance', to: '/student/performance', icon: BarChart3 },
    { label: 'Find Mentors', to: '/student/mentors', icon: Users },
    { label: 'My Bookings', to: '/student/bookings', icon: Calendar },
    { label: 'Payments & Donations', to: '/student/payments', icon: CreditCard },
    { label: 'Reviews', to: '/student/reviews', icon: Star },
    { label: 'My Downloads', to: '/student/downloads', icon: Download },
    { label: 'My Profile', to: '/student/profile', icon: UserCircle },
    { label: 'Settings', to: '/student/settings', icon: Settings },
  ],
  mentor: [
    { label: 'Dashboard', to: '/mentor/dashboard', icon: LayoutDashboard },
    { label: 'My Profile & Expertise', to: '/mentor/profile', icon: UserCircle },
    { label: 'Services & Time Slots', to: '/mentor/services', icon: Calendar },
    { label: 'Bookings & Sessions', to: '/mentor/bookings', icon: ClipboardList },
    { label: 'Reviews & Earnings', to: '/mentor/reviews', icon: Star },
    { label: 'Settings', to: '/mentor/settings', icon: Settings },
  ],
  admin: [
    { label: 'Overview Dashboard', to: '/admin/overview', icon: LayoutDashboard },
    { label: 'Student Management', to: '/admin/students', icon: Users },
    { label: 'Mentor Management', to: '/admin/mentors', icon: ShieldCheck },
    { label: 'Learning Modules', to: '/admin/modules', icon: BookOpen },
    { label: 'PDF Uploads', to: '/admin/pdfs', icon: FileUp },
    { label: 'Question Bank', to: '/admin/questions', icon: HelpCircle },
    { label: 'Quiz Management', to: '/admin/quizzes', icon: CheckSquare },
    { label: 'Mock Test Management', to: '/admin/tests', icon: ClipboardList },
    { label: 'Puzzle Management', to: '/admin/puzzles', icon: Puzzle },
    { label: 'Booking Management', to: '/admin/bookings', icon: Calendar },
    { label: 'Payment Management', to: '/admin/payments', icon: CreditCard },
    { label: 'Donation Management', to: '/admin/donations', icon: HeartHandshake },
    { label: 'Reviews & Feedback', to: '/admin/reviews', icon: MessageSquare },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell },
    { label: 'Reports & Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
};

export default function DashboardLayout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('cb-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const items = SIDEBAR_MENUS[user?.role] || SIDEBAR_MENUS.student;

  // Apply and remember the theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('cb-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    let mounted = true;
    const fetchNotifs = async () => {
      try {
        const { data } = await api.get('/notifications/my');
        if (mounted) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Ignore silent notif errors
      }
    };
    fetchNotifs();
    return () => {
      mounted = false;
    };
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B1D3A] text-white">
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg cb-gold-gradient flex items-center justify-center text-[#0B1D3A]">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-display text-lg font-bold">
            Career<span className="text-[#DFB94A]">Bridge</span>
          </span>
        </Link>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-300">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#DFB94A]">
            {user?.role} Portal
          </p>
          <p className="text-sm font-medium truncate mt-0.5">{user?.fullName}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#C59B27] text-[#0B1D3A] font-semibold shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF7F2]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-68 max-w-[80vw] h-full shadow-2xl">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-[#E8DFD0] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#0B1D3A] hover:bg-[#FAF7F2]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-[#0B1D3A] truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-3 relative">
            <Link
              to="/donate"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C59B27]/40 text-xs font-semibold text-[#946F0E] hover:bg-[#C59B27]/10"
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              Sponsor Students
            </Link>

            <button
              onClick={() => setDarkMode((d) => !d)}
              className="p-2 rounded-xl border border-[#E8DFD0] bg-white hover:bg-[#FAF7F2] text-[#0B1D3A] cursor-pointer"
              aria-label="Toggle dark mode"
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative p-2 rounded-xl border border-[#E8DFD0] bg-white hover:bg-[#FAF7F2] text-[#0B1D3A] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C59B27] text-[#0B1D3A] text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl border border-[#E8DFD0] shadow-xl p-4 z-50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-[#0B1D3A]">Notifications</span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-500 hover:text-[#0B1D3A]"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {notifications.filter((n) => n.channel === 'in_app').length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                  ) : (
                    notifications
                      .filter((n) => n.channel === 'in_app')
                      .slice(0, 8)
                      .map((n) => (
                        <div
                          key={n._id}
                          onClick={() => !n.isRead && markRead(n._id)}
                          className={`p-2.5 rounded-xl border text-xs cursor-pointer ${
                            n.isRead
                              ? 'bg-white border-slate-100 text-slate-600'
                              : 'bg-[#FAF7F2] border-[#C59B27]/40 text-[#0B1D3A]'
                          }`}
                        >
                          <p className="font-semibold">{n.subject || n.eventType}</p>
                          <p className="mt-0.5 line-clamp-2">{n.message}</p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}