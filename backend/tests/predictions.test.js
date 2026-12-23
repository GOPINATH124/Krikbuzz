import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { WebSocket } from 'ws';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { getBucketForRuns, scorePrediction } from '../src/utils/scoring.js';
import { matchStore, resetMemoryMatches } from '../src/services/matchStore.js';
import { resetMemoryUsers } from '../src/services/userStore.js';
import { predictionStore, resetMemoryPredictions } from '../src/services/predictionStore.js';
import { emitNextBall } from '../src/services/simulator.js';
import { wsHub } from '../src/ws/hub.js';

const app = createApp();

describe('Predictions, Scoring & Leaderboard', () => {
  beforeEach(async () => {
    resetMemoryMatches();
    resetMemoryUsers();
    resetMemoryPredictions();
    await matchStore.ensureDemoMatch();
  });

  afterEach(() => {
    wsHub.close();
  });

  it('getBucketForRuns handles 5/6 and 10/11 boundary edges accurately', () => {
    assert.equal(getBucketForRuns(0), '0-5');
    assert.equal(getBucketForRuns(5), '0-5');
    assert.equal(getBucketForRuns(6), '6-10');
    assert.equal(getBucketForRuns(10), '6-10');
    assert.equal(getBucketForRuns(11), '11+');
    assert.equal(getBucketForRuns(24), '11+');
  });

  it('scorePrediction awards 10 for exact, 3 for adjacent, and 0 otherwise', () => {
    assert.equal(scorePrediction('0-5', 4), 10);
    assert.equal(scorePrediction('0-5', 7), 3);
    assert.equal(scorePrediction('0-5', 12), 0);

    assert.equal(scorePrediction('6-10', 8), 10);
    assert.equal(scorePrediction('6-10', 3), 3);
    assert.equal(scorePrediction('6-10', 14), 3);

    assert.equal(scorePrediction('11+', 15), 10);
    assert.equal(scorePrediction('11+', 9), 3);
    assert.equal(scorePrediction('11+', 2), 0);
  });

  it('rejects double predictions and late (locked over) predictions with 409', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      email: 'fan1@example.com',
      password: 'password123',
      name: 'Fan One',
    });
    const token = signup.body.token;

    // Over 0 hasn't started yet -> prediction allowed (201)
    const ok = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${token}`)
      .send({ innings: 1, over: 0, bucket: '6-10' });
    assert.equal(ok.status, 201);

    // Double prediction for same over -> 409
    const dup = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${token}`)
      .send({ innings: 1, over: 0, bucket: '0-5' });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error.code, 'DUPLICATE_PREDICTION');

    // Start over 0 by emitting 1 ball -> over 0 is now locked
    await emitNextBall('demo', { runs: 1, extras: null, wicket: null });

    const signup2 = await request(app).post('/api/auth/signup').send({
      email: 'fan2@example.com',
      password: 'password123',
      name: 'Fan Two',
    });

    const late = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${signup2.body.token}`)
      .send({ innings: 1, over: 0, bucket: '0-5' });
    assert.equal(late.status, 409);
    assert.equal(late.body.error.code, 'OVER_LOCKED');
  });

  it('scores completed over once, ranks leaderboard, and broadcasts leaderboard over WS', async () => {
    const server = http.createServer(app);
    wsHub.attach(server, { heartbeatMs: 60000 });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const wsUrl = `ws://127.0.0.1:${server.address().port}/ws?matchId=demo&since=0`;

    const ws = new WebSocket(wsUrl);
    const messages = [];
    await new Promise((resolve) => {
      ws.on('message', (raw) => messages.push(JSON.parse(raw.toString())));
      ws.on('open', resolve);
    });

    const u1 = await request(app).post('/api/auth/signup').send({
      email: 'u1@example.com',
      password: 'password123',
      name: 'Exact Winner',
    });
    const u2 = await request(app).post('/api/auth/signup').send({
      email: 'u2@example.com',
      password: 'password123',
      name: 'Adjacent Runner',
    });

    await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${u1.body.token}`)
      .send({ innings: 1, over: 0, bucket: '6-10' });

    await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${u2.body.token}`)
      .send({ innings: 1, over: 0, bucket: '0-5' });

    // Emit 6 legal balls totaling 8 runs (bucket "6-10")
    for (const runs of [1, 2, 1, 0, 4, 0]) {
      await emitNextBall('demo', { runs, extras: null, wicket: null });
    }

    await new Promise((r) => setTimeout(r, 40));

    const lbRes = await request(app).get('/api/matches/demo/leaderboard');
    assert.equal(lbRes.status, 200);
    assert.deepEqual(
      lbRes.body.leaderboard.map((e) => ({ rank: e.rank, name: e.name, points: e.points })),
      [
        { rank: 1, name: 'Exact Winner', points: 10 },
        { rank: 2, name: 'Adjacent Runner', points: 3 },
      ]
    );

    // Ensure predictions are marked scored and not scored twice
    const unscored = await predictionStore.getUnscoredForOver('demo', 1, 0);
    assert.equal(unscored.length, 0);

    const lbMsg = messages.find((m) => m.type === 'leaderboard');
    assert.ok(lbMsg);
    assert.equal(lbMsg.leaderboard.length, 2);

    ws.close();
    wsHub.close();
    await new Promise((resolve) => server.close(resolve));
  });
});
