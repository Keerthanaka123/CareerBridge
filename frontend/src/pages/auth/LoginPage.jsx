import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, GraduationCap } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AlertMessage from '../../components/common/AlertMessage';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const ROLE_REDIRECT = {
  student: '/student/dashboard',
  mentor: '/mentor/dashboard',
  admin: '/admin/dashboard',
};

const LoginPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { loginSuccess } = useAuth();

  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [notFoundAccount, setNotFoundAccount] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setNotFoundAccount(false);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      });

      loginSuccess(res.data.token, res.data.user);
      toast.success(`Welcome back, ${res.data.user.fullName}!`);
      navigate(ROLE_REDIRECT[res.data.user.role] || '/');
    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.message || 'Unable to log in. Please try again.';
      setErrorMsg(msg);
      if (status === 404 || msg.toLowerCase().includes('sign up first')) {
        setNotFoundAccount(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory-100">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl navy-gradient text-gold-400 flex items-center justify-center mx-auto mb-3 shadow-premium">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-navy-900">Welcome Back</h1>
            <p className="text-sm text-charcoal-500 mt-1">
              Sign in to access your CareerBridge dashboard
            </p>
          </div>

          {location.state?.justRegistered && (
            <AlertMessage
              type="success"
              message="Registration successful! Please log in with your registered email and password."
              className="mb-4"
            />
          )}

          {errorMsg && (
            <div className="mb-4 space-y-2.5">
              <AlertMessage type="error" message={errorMsg} />
              {notFoundAccount && (
                <Button
                  variant="gold"
                  size="sm"
                  className="w-full"
                  onClick={() => navigate('/signup')}
                >
                  Create Account
                </Button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="text-charcoal-500 hover:text-navy-900"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              required
            />

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-charcoal-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-ivory-300 text-navy-900 focus:ring-gold-400"
                />
                <span>Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="font-medium text-navy-900 hover:text-gold-600"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-ivory-200 text-center space-y-2">
            <p className="text-sm text-charcoal-600">New to CareerBridge?</p>
            <Button variant="outline" className="w-full" onClick={() => navigate('/signup')}>
              Create Account
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
};

export default LoginPage;
