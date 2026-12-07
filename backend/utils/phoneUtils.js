/**
 * Validate and normalize Indian 10-digit mobile numbers (optionally prefixed with +91 or 0).
 * Rejects repeated digits (e.g., 9999999999) and obvious sequential/invalid patterns.
 */
const INVALID_PATTERNS = new Set([
  '9876543210',
  '0123456789',
  '1234567890',
  '9999999999',
  '8888888888',
  '7777777777',
  '6666666666',
]);

function normalizeIndianPhone(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\s\-()]/g, '');

  // Reject if any letters or invalid symbols remain
  if (!/^(\+91|91|0)?\d{10}$/.test(cleaned)) {
    return null;
  }

  const tenDigits = cleaned.slice(-10);

  // Indian mobile numbers start with 6, 7, 8, or 9
  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }

  // Reject all identical digits (e.g. 9999999999)
  if (/^(\d)\1{9}$/.test(tenDigits)) {
    return null;
  }

  // Reject repeating 2-digit patterns like 9898989898
  if (/^(\d\d)\1{4}$/.test(tenDigits)) {
    return null;
  }

  // Reject sequential patterns
  if (INVALID_PATTERNS.has(tenDigits)) {
    return null;
  }

  return `+91${tenDigits}`;
}

module.exports = { normalizeIndianPhone };
