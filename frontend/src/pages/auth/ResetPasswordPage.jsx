import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AlertMessage from '../../components/common/AlertMessage';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { token, password, confirmPassword });
      toast.success(res.data.message);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory-100">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <h1 className="font-serif text-2xl font-bold text-navy-900 mb-1">Reset Password</h1>
          <p className="text-sm text-charcoal-500 mb-5">Choose a strong new password for your account.</p>

          {error && <AlertMessage type="error" message={error} className="mb-4" />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Reset Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
            <Input
              label="New Password"
              type="password"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ chars, upper, lower, number, special"
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              icon={Lock}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <Button type="submit" variant="gold" className="w-full" loading={loading}>
              Update Password
            </Button>
          </form>

          <p className="text-center text-sm text-charcoal-600 mt-5">
            <Link to="/login" className="font-semibold text-navy-900 underline">
              Back to Login
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
};

export default ResetPasswordPage;
