import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  HelpCircle,
  Puzzle,
  ClipboardCheck,
  TrendingUp,
  Users,
  Calendar,
  CreditCard,
  Star,
  Download,
  User,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  GraduationCap,
  FileUp,
  Database,
  ShieldCheck,
  BarChart3,
  HeartHandshake,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api, { resolveAssetUrl } from '../../services/api';

const SIDEBAR_MENUS = {
  student: [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Learning Academy', to: '/student/academy', icon: BookOpen },
    { label: 'Practice Zone', to: '/student/practice', icon: HelpCircle },
    { label: 'Puzzle Zone', to: '/student/puzzles', icon: Puzzle },
    { label: 'Mock Tests', to: '/student/tests', icon: ClipboardCheck },
    { label: 'My Performance', to: '/student/performance', icon: TrendingUp },
    { label: 'Find Mentors', to: '/student/mentors', icon: Users },
    { label: 'My Bookings', to: '/student/bookings', icon: Calendar },
    { label: 'Payments & Donations', to: '/student/payments', icon: CreditCard },
    { label: 'Reviews', to: '/student/reviews', icon: Star },
    { label: 'My Downloads', to: '/student/downloads', icon: Download },
    { label: 'My Profile', to: '/student/profile', icon: User },
    { label: 'Settings', to: '/student/settings', icon: Settings },
  ],
  mentor: [
    { label: 'Dashboard', to: '/mentor/dashboard', icon: LayoutDashboard },
    { label: 'Mentor Profile & Slots', to: '/mentor/profile', icon: User },
    { label: 'Bookings & Sessions', to: '/mentor/bookings', icon: Calendar },
    { label: 'Reviews', to: '/mentor/reviews', icon: Star },
    { label: 'Earnings', to: '/mentor/earnings', icon: CreditCard },
    { label: 'Settings', to: '/mentor/settings', icon: Settings },
  ],
  admin: [
    { label: 'Overview Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Student Management', to: '/admin/students', icon: Users },
    { label: 'Mentor Management', to: '/admin/mentors', icon: ShieldCheck },
    { label: 'Learning Modules', to: '/admin/modules', icon: BookOpen },
    { label: 'PDF Uploads', to: '/admin/pdfs', icon: FileUp },
    { label: 'Question Bank', to: '/admin/questions', icon: Database },
    { label: 'Quiz Management', to: '/admin/quizzes', icon: HelpCircle },
    { label: 'Mock Test Management', to: '/admin/tests', icon: ClipboardCheck },
    { label: 'Puzzle Management', to: '/admin/puzzles', icon: Puzzle },
    { label: 'Booking Management', to: '/admin/bookings', icon: Calendar },
    { label: 'Payment Management', to: '/admin/payments', icon: CreditCard },
    { label: 'Donation Management', to: '/admin/donations', icon: HeartHandshake },
    { label: 'Reviews and Feedback', to: '/admin/reviews', icon: Star },
    { label: 'Notifications', to: '/admin/notifications', icon: MessageSquare },
    { label: 'Reports & Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
};

const DashboardLayout = ({ title, subtitle, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const menuItems = SIDEBAR_MENUS[user?.role] || SIDEBAR_MENUS.student;

  useEffect(() => {
    let mounted = true;
    api
      .get('/admin/my-notifications')
      .then((res) => {
        if (mounted) setNotifications(res.data.notifications || []);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markRead = async (id) => {
    try {
      await api.patch(`/admin/my-notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-navy-950 text-ivory-100 w-64 border-r border-gold-500/20">
      <div className="p-5 flex items-center justify-between border-b border-white/10">
        <button onClick={() => navigate('/')} className="flex items-center gap-2.5 text-left">
          <div className="w-9 h-9 rounded-xl gold-gradient flex items-center justify-center text-navy-950">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="font-serif font-bold text-base text-white leading-none">
              Career<span className="text-gold-400">Bridge</span>
            </p>
            <p className="text-[11px] uppercase tracking-wider text-gold-300 mt-1">{user?.role} Portal</p>
          </div>
        </button>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-ivory-200 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gold-500 text-navy-950 font-semibold shadow-gold'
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
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-950/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-ivory-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-navy-900 hover:bg-ivory-200"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-navy-900 truncate">{title}</h1>
              {subtitle && <p className="text-xs text-charcoal-500 truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((p) => !p)}
                className="relative p-2 rounded-xl bg-ivory-100 hover:bg-ivory-200 text-navy-900 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gold-500 text-navy-950 text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-ivory-300 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-ivory-200">
                    <span className="text-sm font-bold text-navy-900">Notifications</span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-charcoal-500 hover:text-navy-900"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-charcoal-500 py-4 text-center">No notifications yet.</p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {notifications.slice(0, 8).map((n) => (
                        <div
                          key={n._id}
                          onClick={() => markRead(n._id)}
                          className={`p-2.5 rounded-xl text-xs cursor-pointer transition-colors ${
                            n.isRead ? 'bg-ivory-50 text-charcoal-500' : 'bg-gold-400/10 text-navy-900 border border-gold-400/30'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-0.5 leading-snug">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 pl-2 border-l border-ivory-200">
              {user?.avatar ? (
                <img
                  src={resolveAssetUrl(user.avatar)}
                  alt={user.fullName}
                  className="w-8 h-8 rounded-full object-cover border border-gold-400"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-navy-900 text-gold-400 font-bold text-xs flex items-center justify-center">
                  {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-navy-900 leading-none">{user?.fullName}</p>
                <p className="text-[11px] text-charcoal-500 capitalize mt-0.5">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
