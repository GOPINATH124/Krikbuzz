import { describe, it, expect } from 'vitest';
import {
  passwordStrengthLabel,
  validateConfirm,
  validateEmail,
  validateName,
  validatePassword,
} from '../src/utils/validators.js';

describe('validators.js', () => {
  it('validates email format', () => {
    expect(validateEmail('')).not.toBe('');
    expect(validateEmail('bad-email')).not.toBe('');
    expect(validateEmail('fan@krikbuzz.local')).toBe('');
  });

  it('validates password length >= 8 and strength label', () => {
    expect(validatePassword('')).not.toBe('');
    expect(validatePassword('short')).not.toBe('');
    expect(validatePassword('StrongPass1!')).toBe('');
    expect(passwordStrengthLabel('StrongPass1!')).toMatch(/Strong/);
  });

  it('validates name between 2 and 40 trimmed characters', () => {
    expect(validateName(' A ')).not.toBe('');
    expect(validateName('A'.repeat(41))).not.toBe('');
    expect(validateName('Aarav')).toBe('');
  });

  it('validates confirm password match', () => {
    expect(validateConfirm('password123', '')).not.toBe('');
    expect(validateConfirm('password123', 'different')).not.toBe('');
    expect(validateConfirm('password123', 'password123')).toBe('');
  });
});
