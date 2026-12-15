import { useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import { Button, Card, Input, ErrorAlert } from '../../components/common/UI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getRoleHomePath } from '../../components/common/ProtectedRoute';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    searchParams.get('expired') ? 'Your session expired. Please log in again.' : ''
  );
  const [notRegistered, setNotRegistered] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setNotRegistered(false);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const loggedInUser = await login({ email: email.trim().toLowerCase(), password, rememberMe });
      showToast(`Welcome back, ${loggedInUser.fullName}!`, 'success');
      const target = location.state?.from || getRoleHomePath(loggedInUser.role);
      navigate(target, { replace: true });
    } catch (err) {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message || 'Unable to log in.';
      setErrorMsg(msg);
      if (code === 'ACCOUNT_NOT_FOUND') {
        setNotRegistered(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl cb-navy-gradient text-[#DFB94A] flex items-center justify-center mx-auto mb-3">
              <LogIn className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1D3A]">Welcome Back</h1>
            <p className="text-sm text-slate-600 mt-1">
              Log in to access your CareerBridge portal
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 space-y-2">
              <ErrorAlert message={errorMsg} />
              {notRegistered && (
                <Link to="/register" className="block">
                  <Button variant="gold" size="sm" className="w-full">
                    Create Account
                  </Button>
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />

            <div>
              <label className="block text-sm font-medium text-[#0B1D3A] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#E2D9C8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B27]/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-[#0B1D3A]"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="font-semibold text-[#946F0E] hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Log In
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600 mt-6">
            New to CareerBridge?{' '}
            <Link to="/register" className="font-semibold text-[#946F0E] hover:underline">
              Create Account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
