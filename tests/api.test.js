import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { WebSocket } from 'ws';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { resetInMemoryStore, store } from '../src/store/index.js';
import { ensureDemoMatch, emitBall } from '../src/services/simulator.js';
import { wsHub } from '../src/services/wsHub.js';
import { signToken } from '../src/middleware/auth.js';

let app;
let server;
let baseUrl;
let wsBaseUrl;

before(async () => {
  app = createApp();
  server = http.createServer(app);
  wsHub.attach(server);

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      wsBaseUrl = `ws://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  wsHub.close();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(async () => {
  resetInMemoryStore();
  await ensureDemoMatch();
});

async function createAdminToken() {
  const passwordHash = await bcrypt.hash('adminpass', 10);
  const admin = await store.createUser({
    email: 'admin@krikbuzz.test',
    passwordHash,
    name: 'Admin',
    role: 'admin',
  });
  return signToken(admin);
}

describe('Krikbuzz Live API', () => {
  it('GET /api/health returns {"status":"ok"}', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });

  it('POST /api/auth/signup and POST /api/auth/login return token and user', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      email: 'alice@example.com',
      password: 'password123',
      name: 'Alice',
    });

    assert.equal(signup.status, 201);
    assert.ok(signup.body.token);
    assert.equal(signup.body.user.email, 'alice@example.com');
    assert.equal(signup.body.user.name, 'Alice');

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });

    assert.equal(login.status, 200);
    assert.ok(login.body.token);
    assert.equal(login.body.user.email, 'alice@example.com');

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong-password',
    });
    assert.equal(badLogin.status, 401);
  });

  it('GET /api/matches includes the live demo match', async () => {
    const res = await request(app).get('/api/matches');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.matches));
    const demo = res.body.matches.find((m) => m.id === 'demo');
    assert.ok(demo);
    assert.equal(demo.status, 'live');
  });

  it('GET /api/matches/:id/balls?since=<seq> returns balls strictly after seq', async () => {
    await emitBall('demo', { runs: 1 });
    await emitBall('demo', { runs: 4 });
    await emitBall('demo', { runs: 6 });

    const res = await request(app).get('/api/matches/demo/balls?since=1');
    assert.equal(res.status, 200);
    assert.equal(res.body.balls.length, 2);
    assert.deepEqual(
      res.body.balls.map((b) => b.seq),
      [2, 3]
    );
  });

  it('WS /ws?matchId=demo&since=<seq> replays missed balls and streams live balls', async () => {
    await emitBall('demo', { runs: 1 });
    await emitBall('demo', { runs: 2 });

    const received = [];
    const ws = new WebSocket(`${wsBaseUrl}/ws?matchId=demo&since=1`);

    await new Promise((resolve, reject) => {
      ws.on('error', reject);
      ws.on('message', (raw) => {
        received.push(JSON.parse(raw.toString()));
        if (received.length === 2) resolve();
      });
      ws.on('open', async () => {
        // Trigger a live ball after replay of seq=2.
        setTimeout(() => {
          emitBall('demo', { runs: 4 }).catch(reject);
        }, 50);
      });
    });

    ws.close();
    assert.equal(received[0].type, 'ball');
    assert.equal(received[0].seq, 2);
    assert.equal(received[1].type, 'ball');
    assert.equal(received[1].seq, 3);
  });

  it('POST /api/matches/:id/predictions & GET /api/matches/:id/leaderboard settle over points', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      email: 'bob@example.com',
      password: 'password123',
      name: 'Bob',
    });
    const token = signup.body.token;

    // Invalid bucket rejected
    const badPred = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${token}`)
      .send({ innings: 1, over: 0, bucket: '100+' });
    assert.equal(badPred.status, 400);

    // Valid prediction for over 0 in bucket "6-10"
    const pred = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${token}`)
      .send({ innings: 1, over: 0, bucket: '6-10' });
    assert.equal(pred.status, 201);

    // Simulate 6 balls totaling 8 runs (within "6-10")
    const runsPerBall = [1, 2, 1, 0, 4, 0];
    for (const runs of runsPerBall) {
      await emitBall('demo', { runs, isWicket: false });
    }

    const lb = await request(app).get('/api/matches/demo/leaderboard');
    assert.equal(lb.status, 200);
    assert.equal(lb.body.leaderboard.length, 1);
    assert.equal(lb.body.leaderboard[0].name, 'Bob');
    assert.equal(lb.body.leaderboard[0].points, 10);
  });

  it('POST /api/matches/:id/chat and POST /api/matches/:id/ask work as expected', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      email: 'carol@example.com',
      password: 'password123',
      name: 'Carol',
    });
    const token = signup.body.token;

    const chat = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What a match!' });
    assert.equal(chat.status, 201);
    assert.equal(chat.body.message.text, 'What a match!');

    const ask = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'What is the current score?' });
    assert.equal(ask.status, 200);
    assert.equal(typeof ask.body.answer, 'string');
    assert.ok(ask.body.answer.length > 0);
  });

  it('POST /api/matches/:id/simulate requires admin role', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      email: 'user@example.com',
      password: 'password123',
      name: 'Regular User',
    });

    const forbidden = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${signup.body.token}`)
      .send({ runs: 4 });
    assert.equal(forbidden.status, 403);

    const adminToken = await createAdminToken();
    const ok = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ runs: 6 });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.ball.seq, 1);
    assert.equal(ok.body.ball.runs, 6);
  });
});
