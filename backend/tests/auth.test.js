import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { resetMemoryUsers } from '../src/services/userStore.js';
import { seedUsers } from '../src/services/seed.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { env } from '../src/config/env.js';

const app = createApp();

// Minimal app to test requireAuth + requireRole("admin") directly
const roleTestApp = express();
roleTestApp.get('/admin-only', requireAuth, requireRole('admin'), (req, res) => {
  res.json({ ok: true, user: req.user });
});
roleTestApp.use(errorHandler);

describe('Auth & RBAC', () => {
  beforeEach(() => {
    resetMemoryUsers();
  });

  it('POST /api/auth/signup creates a fan user without passwordHash and rejects invalid inputs', async () => {
    const badEmail = await request(app).post('/api/auth/signup').send({
      email: 'not-an-email',
      password: 'password123',
      name: 'Alice',
    });
    assert.equal(badEmail.status, 400);

    const shortPw = await request(app).post('/api/auth/signup').send({
      email: 'alice@example.com',
      password: 'short',
      name: 'Alice',
    });
    assert.equal(shortPw.status, 400);

    const res = await request(app).post('/api/auth/signup').send({
      email: 'ALICE@Example.com',
      password: 'password123',
      name: 'Alice',
      role: 'admin', // Must be ignored server-side
    });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'alice@example.com');
    assert.equal(res.body.user.role, 'fan');
    assert.equal(res.body.user.passwordHash, undefined);
  });

  it('POST /api/auth/signup returns 409 on duplicate email', async () => {
    await request(app).post('/api/auth/signup').send({
      email: 'bob@example.com',
      password: 'password123',
      name: 'Bob',
    });

    const dup = await request(app).post('/api/auth/signup').send({
      email: 'bob@example.com',
      password: 'password123',
      name: 'Bob Again',
    });

    assert.equal(dup.status, 409);
    assert.equal(dup.body.error.code, 'EMAIL_EXISTS');
  });

  it('POST /api/auth/login returns 401 on bad credentials and 200 on valid login', async () => {
    await request(app).post('/api/auth/signup').send({
      email: 'carol@example.com',
      password: 'password123',
      name: 'Carol',
    });

    const bad = await request(app).post('/api/auth/login').send({
      email: 'carol@example.com',
      password: 'wrongpassword',
    });
    assert.equal(bad.status, 401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'carol@example.com',
      password: 'password123',
    });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);
    assert.equal(ok.body.user.passwordHash, undefined);
  });

  it('protected route without token returns 401', async () => {
    const res = await request(app).get('/api/auth/me');
    assert.equal(res.status, 401);
  });

  it('admin-only route returns 403 for fan and 200 for seeded admin', async () => {
    env.adminEmail = 'admin@krikbuzz.local';
    env.adminPassword = 'adminpassword123';
    await seedUsers();

    const fanLogin = await request(app).post('/api/auth/login').send({
      email: env.fanEmail,
      password: env.fanPassword,
    });
    assert.equal(fanLogin.status, 200);

    const fanAttempt = await request(roleTestApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${fanLogin.body.token}`);
    assert.equal(fanAttempt.status, 403);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: env.adminEmail,
      password: env.adminPassword,
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.user.role, 'admin');

    const adminAttempt = await request(roleTestApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    assert.equal(adminAttempt.status, 200);
    assert.equal(adminAttempt.body.ok, true);
  });
});
