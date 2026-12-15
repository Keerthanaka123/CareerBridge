import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, Check, X } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import { Button, Card, Input, ErrorAlert } from '../../components/common/UI';
import {
  validateFullName,
  validateEmail,
  validateIndianPhone,
  evaluatePasswordStrength,
} from '../../utils/validation';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    acceptedTerms: false,
  });
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pwdStrength = evaluatePasswordStrength(form.password);

  const runValidation = () => {
    const nextErrors = {};
    const nameErr = validateFullName(form.fullName);
    if (nameErr) nextErrors.fullName = nameErr;

    const emailErr = validateEmail(form.email);
    if (emailErr) nextErrors.email = emailErr;

    const phoneErr = validateIndianPhone(form.phone);
    if (phoneErr) nextErrors.phone = phoneErr;

    if (!pwdStrength.isValid) {
      nextErrors.password =
        'Password must be 8+ characters with uppercase, lowercase, number, and special character.';
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (!['student', 'mentor'].includes(form.role)) {
      nextErrors.role = 'Please select Student or Mentor.';
    }

    if (!form.acceptedTerms) {
      nextErrors.acceptedTerms = 'You must accept the Terms and Conditions to register.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!runValidation()) return;

    setSubmitting(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
        acceptedTerms: form.acceptedTerms,
      };
      const { data } = await api.post('/auth/register', payload);
      showToast(data.message || 'Registration successful! Please log in.', 'success');
      navigate('/login', { state: { registeredEmail: payload.email } });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Registration failed. Please check your details.';
      setServerError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-lg">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl cb-navy-gradient text-[#DFB94A] flex items-center justify-center mx-auto mb-3">
              <UserPlus className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1D3A]">Create Your CareerBridge Account</h1>
            <p className="text-sm text-slate-600 mt-1">
              Join as a Student or Mentor. Admins are provisioned securely by the platform.
            </p>
          </div>

          {serverError && (
            <div className="mb-4">
              <ErrorAlert message={serverError} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Full Name"
              placeholder="e.g., Aarav Sharma"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              error={errors.fullName}
              required
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="you@college.edu"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
                required
              />
              <Input
                label="Phone Number (India)"
                type="tel"
                placeholder="+91 9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                error={errors.phone}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0B1D3A] mb-1.5">Account Role</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'student', label: 'Student', desc: 'Learn, practice & book mentors' },
                  { id: 'mentor', label: 'Mentor', desc: 'Guide students & host sessions' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setForm({ ...form, role: opt.id })}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      form.role === opt.id
                        ? 'border-[#C59B27] bg-[#FAF7F2] ring-2 ring-[#C59B27]/30'
                        : 'border-[#E2D9C8] bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#0B1D3A]">{opt.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
              {errors.role && <p className="text-xs text-rose-600 mt-1">{errors.role}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0B1D3A] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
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
              {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password}</p>}

              {form.password && (
                <div className="mt-2 p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Password Strength</span>
                    <span className="font-semibold text-[#0B1D3A]">{pwdStrength.label}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${pwdStrength.color}`}
                      style={{ width: `${(pwdStrength.passedCount / 5) * 100}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600">
                    {[
                      ['length', '8+ characters'],
                      ['upper', 'Uppercase letter'],
                      ['lower', 'Lowercase letter'],
                      ['number', 'Number (0-9)'],
                      ['special', 'Special character'],
                    ].map(([k, txt]) => (
                      <span key={k} className="inline-flex items-center gap-1">
                        {pwdStrength.checks[k] ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <X className="w-3 h-3 text-slate-400" />
                        )}
                        {txt}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0B1D3A] mb-1.5">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirmPwd ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Re-enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#E2D9C8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B27]/50"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-[#0B1D3A]"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-rose-600 mt-1">{errors.confirmPassword}</p>
              )}
            </div>

            <div>
              <label className="flex items-start gap-2.5 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.acceptedTerms}
                  onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })}
                  className="mt-1 rounded border-slate-300 text-[#0B1D3A]"
                />
                <span>
                  I agree to the CareerBridge Terms and Conditions and consent to transactional
                  account & booking updates.
                </span>
              </label>
              {errors.acceptedTerms && (
                <p className="text-xs text-rose-600 mt-1">{errors.acceptedTerms}</p>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#946F0E] hover:underline">
              Log in here
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
