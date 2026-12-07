import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AlertMessage from '../../components/common/AlertMessage';
import api from '../../services/api';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory-100">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <h1 className="font-serif text-2xl font-bold text-navy-900 mb-1">Forgot Password</h1>
          <p className="text-sm text-charcoal-500 mb-5">
            Enter your registered email address to receive a password reset link.
          </p>

          {error && <AlertMessage type="error" message={error} className="mb-4" />}
          {result && (
            <div className="mb-4 space-y-2">
              <AlertMessage type="success" message={result.message} />
              {result.devResetToken && (
                <div className="p-3 rounded-xl bg-ivory-100 border border-ivory-300 text-xs">
                  <p className="font-semibold text-navy-900">Development Preview Link:</p>
                  <Link
                    to={`/reset-password?token=${result.devResetToken}`}
                    className="text-gold-600 underline break-all"
                  >
                    Open Reset Password Form
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Registered Email"
              type="email"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Send Reset Link
            </Button>
          </form>

          <p className="text-center text-sm text-charcoal-600 mt-5">
            Remembered it?{' '}
            <Link to="/login" className="font-semibold text-navy-900 underline">
              Back to Login
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
};

export default ForgotPasswordPage;
