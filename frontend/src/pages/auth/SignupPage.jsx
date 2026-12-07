import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Phone, User, Lock, GraduationCap, Check, X } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AlertMessage from '../../components/common/AlertMessage';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  validateFullName,
  validateEmail,
  validateIndianPhone,
  evaluatePasswordStrength,
} from '../../utils/validators';

const SignupPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    termsAccepted: false,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const strength = evaluatePasswordStrength(form.password);

  const validateForm = () => {
    const next = {};
    const nameErr = validateFullName(form.fullName);
    if (nameErr) next.fullName = nameErr;

    const emailErr = validateEmail(form.email);
    if (emailErr) next.email = emailErr;

    const phoneErr = validateIndianPhone(form.phone);
    if (phoneErr) next.phone = phoneErr;

    if (!strength.isValid) {
      next.password =
        'Password must be 8+ chars with uppercase, lowercase, number, and special character.';
    }

    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }

    if (!['student', 'mentor'].includes(form.role)) {
      next.role = 'Select Student or Mentor.';
    }

    if (!form.termsAccepted) {
      next.termsAccepted = 'You must accept the Terms and Conditions before registering.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) return;

    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        ...form,
        email: form.email.trim().toLowerCase(),
        fullName: form.fullName.trim(),
      });
      toast.success(res.data.message || 'Registration successful! Please log in.');
      navigate('/login', {
        state: { registeredEmail: form.email.trim().toLowerCase(), justRegistered: true },
      });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your details.';
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory-100">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <Card className="w-full max-w-lg">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl navy-gradient text-gold-400 flex items-center justify-center mx-auto mb-3 shadow-premium">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-navy-900">Create Your CareerBridge Account</h1>
            <p className="text-sm text-charcoal-500 mt-1">
              Register as a Student or Mentor to unlock your portal
            </p>
          </div>

          {serverError && <AlertMessage type="error" message={serverError} className="mb-4" />}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Full Name"
              icon={User}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Aarav Sharma"
              error={errors.fullName}
              required
            />

            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              error={errors.email}
              required
            />

            <Input
              label="Phone Number (India)"
              icon={Phone}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="10-digit mobile or +919876501234"
              error={errors.phone}
              required
            />

            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1.5">Account Role</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'student', label: 'Student' },
                  { value: 'mentor', label: 'Mentor' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm({ ...form, role: opt.value })}
                    className={`py-2.5 px-4 rounded-xl text-sm font-semibold border transition-all ${
                      form.role === opt.value
                        ? 'bg-navy-900 text-gold-400 border-navy-900'
                        : 'bg-ivory-50 text-navy-900 border-ivory-300 hover:border-gold-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {form.role === 'mentor' && (
                <p className="text-xs text-charcoal-500 mt-1.5">
                  Note: Mentor profiles require administrator approval before appearing to students.
                </p>
              )}
            </div>

            <div>
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                icon={Lock}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 8 characters"
                error={errors.password}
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

              {form.password && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-charcoal-500">Password Strength</span>
                    <span className="font-semibold text-navy-900">{strength.label}</span>
                  </div>
                  <div className="h-1.5 bg-ivory-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${strength.color}`}
                      style={{ width: `${(strength.passed / 5) * 100}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] pt-1">
                    {[
                      { ok: strength.checks.length, text: '8+ characters' },
                      { ok: strength.checks.upper, text: 'Uppercase letter' },
                      { ok: strength.checks.lower, text: 'Lowercase letter' },
                      { ok: strength.checks.number, text: 'At least 1 number' },
                      { ok: strength.checks.special, text: 'Special character' },
                    ].map((c) => (
                      <span
                        key={c.text}
                        className={`inline-flex items-center gap-1 ${
                          c.ok ? 'text-emerald-700' : 'text-charcoal-500'
                        }`}
                      >
                        {c.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                        {c.text}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Input
              label="Confirm Password"
              type={showConfirm ? 'text' : 'password'}
              icon={Lock}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter password"
              error={errors.confirmPassword}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  className="text-charcoal-500 hover:text-navy-900"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              required
            />

            <div>
              <label className="flex items-start gap-2.5 text-sm text-charcoal-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.termsAccepted}
                  onChange={(e) => setForm({ ...form, termsAccepted: e.target.checked })}
                  className="mt-1 rounded border-ivory-300 text-navy-900 focus:ring-gold-400"
                />
                <span>
                  I accept the CareerBridge Terms and Conditions and Privacy Policy.
                </span>
              </label>
              {errors.termsAccepted && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.termsAccepted}</p>
              )}
            </div>

            <Button type="submit" variant="gold" size="lg" loading={loading} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-charcoal-600 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-navy-900 hover:text-gold-600 underline">
              Log in here
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
};

export default SignupPage;
