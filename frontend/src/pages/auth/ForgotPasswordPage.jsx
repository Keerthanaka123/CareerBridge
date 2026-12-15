import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import { Button, Card, Input, ErrorAlert } from '../../components/common/UI';
import api from '../../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
      setResult(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to process password reset.');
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
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-[#0B1D3A]">Reset Your Password</h1>
            <p className="text-sm text-slate-600 mt-1">
              Enter your registered email address to receive reset instructions.
            </p>
          </div>

          {error && <ErrorAlert message={error} />}

          {result ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-2">
              <p className="font-semibold">{result.message}</p>
              {result.devResetToken && (
                <div className="pt-2 border-t border-emerald-200">
                  <p className="text-xs text-emerald-700 mb-1">
                    Development Preview (SMTP unconfigured):
                  </p>
                  <Link
                    to={`/reset-password/${result.devResetToken}`}
                    className="text-xs font-bold underline text-[#0B1D3A]"
                  >
                    Open Password Reset Page →
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <Input
                label="Registered Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Button type="submit" loading={loading} className="w-full">
                Send Reset Link
              </Button>
            </form>
          )}

          <p className="text-center text-sm text-slate-600 mt-6">
            <Link to="/login" className="font-semibold text-[#946F0E] hover:underline">
              Back to Login
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
