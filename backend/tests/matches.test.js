import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { matchStore, resetMemoryMatches } from '../src/services/matchStore.js';

const app = createApp();

describe('Matches & Balls API', () => {
  beforeEach(async () => {
    resetMemoryMatches();
    await matchStore.ensureDemoMatch();
  });

  it('GET /api/matches returns matches with scoreboard summary', async () => {
    await matchStore.addBall('demo', {
      innings: 1,
      over: 0,
      ballInOver: 1,
      runs: 4,
      batter: 'R. Sharma',
      bowler: 'P. Cummins',
    });
    await matchStore.addBall('demo', {
      innings: 1,
      over: 0,
      ballInOver: 1,
      runs: 0,
      extras: { type: 'wide', runs: 1 },
      batter: 'R. Sharma',
      bowler: 'P. Cummins',
    });

    const res = await request(app).get('/api/matches');
    assert.equal(res.status, 200);
    assert.equal(res.body.matches.length, 1);

    const demo = res.body.matches[0];
    assert.equal(demo.id, 'demo');
    assert.equal(demo.scoreboard.runs, 5);
    assert.equal(demo.scoreboard.legalBalls, 1);
    assert.equal(demo.scoreboard.overs, '0.1');
  });

  it('GET /api/matches/:id/balls?since=<seq> returns balls with seq > since sorted ascending', async () => {
    await matchStore.addBall('demo', { over: 0, ballInOver: 1, runs: 1, batter: 'A', bowler: 'B' });
    await matchStore.addBall('demo', { over: 0, ballInOver: 2, runs: 2, batter: 'A', bowler: 'B' });
    await matchStore.addBall('demo', { over: 0, ballInOver: 3, runs: 6, batter: 'A', bowler: 'B' });

    const res = await request(app).get('/api/matches/demo/balls?since=1');
    assert.equal(res.status, 200);
    assert.equal(res.body.balls.length, 2);
    assert.deepEqual(
      res.body.balls.map((b) => b.seq),
      [2, 3]
    );

    const notFound = await request(app).get('/api/matches/nonexistent/balls');
    assert.equal(notFound.status, 404);
  });
});
