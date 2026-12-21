import { Router } from 'express';
import bcrypt from 'bcrypt';
import { userStore } from '../services/userStore.js';
import { requireAuth, sanitizeUser, signToken } from '../middleware/auth.js';

export const authRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validationError(message) {
  const err = new Error(message);
  err.status = 400;
  err.code = 'VALIDATION_ERROR';
  return err;
}

authRouter.post('/signup', async (req, res, next) => {
  try {
    const { email, password, name } = req.body || {};

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return next(validationError('Valid email is required'));
    }
    if (typeof password !== 'string' || password.length < 8) {
      return next(validationError('Password must be at least 8 characters'));
    }
    if (typeof name !== 'string' || !name.trim()) {
      return next(validationError('Name is required'));
    }

    const existing = await userStore.findByEmail(email);
    if (existing) {
      const err = new Error('Email is already registered');
      err.status = 409;
      err.code = 'EMAIL_EXISTS';
      return next(err);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Role is enforced server-side: public signup always creates a "fan".
    const user = await userStore.create({
      email,
      passwordHash,
      name: name.trim(),
      role: 'fan',
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return next(validationError('Valid email is required'));
    }
    if (typeof password !== 'string' || !password) {
      return next(validationError('Password is required'));
    }

    const user = await userStore.findByEmail(email);
    if (!user) {
      const err = new Error('Invalid email or password');
      err.status = 401;
      err.code = 'INVALID_CREDENTIALS';
      return next(err);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      const err = new Error('Invalid email or password');
      err.status = 401;
      err.code = 'INVALID_CREDENTIALS';
      return next(err);
    }

    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});
