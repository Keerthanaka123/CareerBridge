/**
 * Frontend validation helpers mirroring backend validation rules strictly.
 */

export function validateFullName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 3) return 'Full name must be at least 3 characters.';
  if (trimmed.length > 50) return 'Full name must not exceed 50 characters.';
  if (!/^[A-Za-z\s]+$/.test(trimmed)) return 'Full name may only contain letters and spaces.';
  if (!/[A-Za-z]/.test(trimmed)) return 'Full name cannot be empty or numbers only.';
  return '';
}

export function validateEmail(email) {
  const trimmed = String(email || '').trim().toLowerCase();
  if (!trimmed) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Please enter a valid email address.';
  return '';
}

export function validateIndianPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s-]/g, '');
  if (!cleaned) return 'Phone number is required.';
  const digits = cleaned.startsWith('+91') ? cleaned.slice(3) : cleaned;
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return 'Enter a valid 10-digit Indian mobile number (optionally starting with +91).';
  }
  if (/^(\d)\1{9}$/.test(digits)) {
    return 'Phone number cannot consist of repeated identical digits.';
  }
  if (['6789012345', '7890123456', '8901234567', '9012345678'].includes(digits)) {
    return 'Please enter a real mobile number.';
  }
  return '';
}

export function evaluatePasswordStrength(password) {
  const val = String(password || '');
  const checks = {
    length: val.length >= 8,
    upper: /[A-Z]/.test(val),
    lower: /[a-z]/.test(val),
    number: /\d/.test(val),
    special: /[^A-Za-z0-9]/.test(val),
  };
  const passedCount = Object.values(checks).filter(Boolean).length;
  let label = 'Weak';
  let color = 'bg-rose-500';
  if (passedCount >= 5) {
    label = 'Strong';
    color = 'bg-emerald-500';
  } else if (passedCount >= 3) {
    label = 'Moderate';
    color = 'bg-amber-500';
  }
  return { checks, passedCount, label, color, isValid: passedCount === 5 };
}
