import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { matchStore, resetMemoryMatches } from '../src/services/matchStore.js';
import { resetMemoryUsers } from '../src/services/userStore.js';
import { seedUsers } from '../src/services/seed.js';
import {
  emitNextBall,
  startSimulator,
  stopSimulator,
  stopAllSimulators,
  isSimulatorRunning,
} from '../src/services/simulator.js';

const app = createApp();

describe('Simulator & Admin /simulate', () => {
  beforeEach(async () => {
    stopAllSimulators();
    resetMemoryMatches();
    resetMemoryUsers();
    await matchStore.ensureDemoMatch();
  });

  afterEach(() => {
    stopAllSimulators();
  });

  it('seq always increases across balls, innings transitions, and match loop resets', async () => {
    const seqs = [];

    // 10 wickets end innings 1 -> switches to innings 2
    for (let i = 0; i < 10; i += 1) {
      const b = await emitNextBall('demo', {
        runs: 0,
        extras: null,
        wicket: { kind: 'bowled', playerOut: `Batter ${i}` },
      });
      seqs.push(b.seq);
    }

    let match = await matchStore.findMatchById('demo');
    assert.equal(match.currentInnings, 2);

    // 10 more wickets end innings 2 -> loops back to innings 1
    for (let i = 0; i < 10; i += 1) {
      const b = await emitNextBall('demo', {
        runs: 0,
        extras: null,
        wicket: { kind: 'caught', playerOut: `Batter2 ${i}` },
      });
      seqs.push(b.seq);
    }

    match = await matchStore.findMatchById('demo');
    assert.equal(match.currentInnings, 1);

    // Emit one more ball after loop reset and verify seq still strictly increases
    const afterLoop = await emitNextBall('demo', { runs: 4, extras: null, wicket: null });
    seqs.push(afterLoop.seq);

    assert.deepEqual(
      seqs,
      Array.from({ length: 21 }, (_, idx) => idx + 1)
    );
  });

  it('resumes from last stored seq with no duplicates after restart', async () => {
    const b1 = await emitNextBall('demo', { runs: 1, extras: null, wicket: null });
    const b2 = await emitNextBall('demo', { runs: 2, extras: null, wicket: null });
    assert.deepEqual([b1.seq, b2.seq], [1, 2]);

    // Simulate stop + restart of simulator
    startSimulator('demo', 1000);
    stopSimulator('demo');
    startSimulator('demo', 1000);

    const b3 = await emitNextBall('demo', { runs: 6, extras: null, wicket: null });
    assert.equal(b3.seq, 3);

    const all = await matchStore.getAllBalls('demo');
    const uniqueSeqs = new Set(all.map((b) => b.seq));
    assert.equal(uniqueSeqs.size, all.length);
  });

  it('POST /api/matches/:id/simulate enforces admin-only access and returns new state', async () => {
    env.adminEmail = 'admin@krikbuzz.local';
    env.adminPassword = 'adminpassword123';
    await seedUsers();

    const noAuth = await request(app).post('/api/matches/demo/simulate').send({ action: 'step' });
    assert.equal(noAuth.status, 401);

    const fanLogin = await request(app).post('/api/auth/login').send({
      email: env.fanEmail,
      password: env.fanPassword,
    });
    const fanAttempt = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${fanLogin.body.token}`)
      .send({ action: 'step' });
    assert.equal(fanAttempt.status, 403);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    const stepRes = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({ action: 'step', count: 2 });
    assert.equal(stepRes.status, 201);
    assert.equal(stepRes.body.balls.length, 2);
    assert.equal(stepRes.body.ball.seq, 2);

    const startRes = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({ action: 'start', intervalMs: 3000 });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.body.running, true);
    assert.equal(isSimulatorRunning('demo'), true);

    const stopRes = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({ action: 'stop' });
    assert.equal(stopRes.status, 200);
    assert.equal(stopRes.body.running, false);
    assert.equal(isSimulatorRunning('demo'), false);
  });
});
