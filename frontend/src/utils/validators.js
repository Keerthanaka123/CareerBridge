export function validateFullName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 3) return 'Full name must be at least 3 characters.';
  if (trimmed.length > 50) return 'Full name cannot exceed 50 characters.';
  if (!/^[A-Za-z\s]+$/.test(trimmed)) return 'Full name may only contain letters and spaces.';
  if (!/[A-Za-z]/.test(trimmed)) return 'Full name cannot consist only of spaces.';
  return '';
}

export function validateEmail(email) {
  const trimmed = String(email || '').trim().toLowerCase();
  if (!trimmed) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Please enter a valid email address.';
  return '';
}

export function validateIndianPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s\-()]/g, '');
  if (!cleaned) return 'Phone number is required.';
  if (!/^(\+91|91|0)?\d{10}$/.test(cleaned)) {
    return 'Enter a valid 10-digit Indian mobile number (optionally with +91).';
  }
  const ten = cleaned.slice(-10);
  if (!/^[6-9]\d{9}$/.test(ten)) {
    return 'Indian mobile numbers must start with 6, 7, 8, or 9.';
  }
  if (/^(\d)\1{9}$/.test(ten) || /^(\d\d)\1{4}$/.test(ten)) {
    return 'Please enter a genuine mobile number (repeated patterns are not allowed).';
  }
  if (['9876543210', '0123456789', '1234567890'].includes(ten)) {
    return 'Sequential test numbers are not allowed.';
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
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(val),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  let label = 'Weak';
  let color = 'bg-rose-500';
  if (passed >= 5) {
    label = 'Strong';
    color = 'bg-emerald-600';
  } else if (passed >= 3) {
    label = 'Fair';
    color = 'bg-gold-500';
  }
  return { checks, passed, isValid: passed === 5, label, color };
}
