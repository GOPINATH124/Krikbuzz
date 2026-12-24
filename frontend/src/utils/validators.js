const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value = '') {
  const trimmed = String(value).trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(value = '') {
  if (!value) return 'Password is required.';
  if (String(value).length < 8) return 'Password must be at least 8 characters.';
  return '';
}

export function validateName(value = '') {
  const trimmed = String(value).trim();
  if (!trimmed) return 'Name is required.';
  if (trimmed.length < 2) return 'Name must be at least 2 characters.';
  if (trimmed.length > 40) return 'Name must be 40 characters or fewer.';
  return '';
}

export function validateConfirm(password = '', confirm = '') {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return '';
}

export function passwordStrengthLabel(password = '') {
  if (!password) return '';
  const hasLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNum = /\d/.test(password);
  const hasSym = /[^A-Za-z0-9]/.test(password);
  const score = [hasLen, hasUpper, hasNum, hasSym].filter(Boolean).length;
  if (!hasLen) return 'Too short — use at least 8 characters.';
  if (score <= 2) return 'Fair — mix uppercase letters, numbers, or symbols.';
  if (score === 3) return 'Good — almost strong.';
  return 'Strong password.';
}
