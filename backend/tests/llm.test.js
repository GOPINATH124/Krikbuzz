import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { WebSocket } from 'ws';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { matchStore, resetMemoryMatches } from '../src/services/matchStore.js';
import { areNumbersGrounded } from '../src/services/matchFacts.js';
import { triggerAsyncCommentary } from '../src/services/commentary.js';
import { wsHub } from '../src/ws/hub.js';

const app = createApp();
const originalFetch = globalThis.fetch;
const originalApiKey = env.llmApiKey;

describe('LLM Commentary & Grounded /ask', () => {
  beforeEach(async () => {
    resetMemoryMatches();
    await matchStore.ensureDemoMatch();
    env.llmApiKey = '';
    globalThis.fetch = originalFetch;
  });

  afterEach(() => {
    env.llmApiKey = originalApiKey;
    globalThis.fetch = originalFetch;
    wsHub.close();
  });

  it('POST /api/matches/:id/ask returns grounded answer matching stored data', async () => {
    await matchStore.addBall('demo', {
      innings: 1,
      over: 0,
      ballInOver: 1,
      runs: 6,
      batter: 'V. Kohli',
      bowler: 'M. Starc',
    });
    await matchStore.addBall('demo', {
      innings: 1,
      over: 0,
      ballInOver: 2,
      runs: 4,
      batter: 'V. Kohli',
      bowler: 'M. Starc',
    });
    await matchStore.addBall('demo', {
      innings: 1,
      over: 0,
      ballInOver: 3,
      runs: 1,
      batter: 'R. Sharma',
      bowler: 'M. Starc',
    });

    const topRes = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'Who is the top scorer?' });
    assert.equal(topRes.status, 200);
    assert.match(topRes.body.answer, /V\. Kohli/);
    assert.match(topRes.body.answer, /10/);

    const sixRes = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'How many sixes so far?' });
    assert.equal(sixRes.status, 200);
    assert.match(sixRes.body.answer, /1 sixes/i);
  });

  it('POST /api/matches/:id/ask refuses out-of-scope questions', async () => {
    const res = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'Who will win the World Cup?' });

    assert.equal(res.status, 200);
    assert.match(res.body.answer, /cannot answer/i);
  });

  it('POST /api/matches/:id/ask still returns an answer when LLM fails or hallucinates numbers', async () => {
    await matchStore.addBall('demo', {
      innings: 1,
      over: 0,
      ballInOver: 1,
      runs: 4,
      batter: 'S. Gill',
      bowler: 'P. Cummins',
    });

    // Case 1: LLM HTTP failure
    env.llmApiKey = 'fake-key';
    env.llmProvider = 'groq';
    globalThis.fetch = async () => {
      throw new Error('Network timeout');
    };

    const failRes = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'What is the current score?' });
    assert.equal(failRes.status, 200);
    assert.match(failRes.body.answer, /4\/0/);

    // Case 2: LLM invents a number not in facts -> rejected by post-check, deterministic fallback used
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'S. Gill has scored 999 runs!' } }],
      }),
    });

    const hallucinatedRes = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'Who is the top scorer?' });
    assert.equal(hallucinatedRes.status, 200);
    assert.doesNotMatch(hallucinatedRes.body.answer, /999/);
    assert.match(hallucinatedRes.body.answer, /S\. Gill/);
    assert.match(hallucinatedRes.body.answer, /4/);

    assert.equal(areNumbersGrounded('Score is 4/0', { runs: 4, wickets: 0 }), true);
    assert.equal(areNumbersGrounded('Score is 999', { runs: 4, wickets: 0 }), false);
  });

  it('async commentary saves on ball and broadcasts {"type":"commentary","seq":n,"text":...}', async () => {
    const server = http.createServer(app);
    wsHub.attach(server, { heartbeatMs: 60000 });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws?matchId=demo&since=0`);
    const messages = [];
    await new Promise((resolve) => {
      ws.on('message', (raw) => messages.push(JSON.parse(raw.toString())));
      ws.on('open', resolve);
    });

    const ball = await matchStore.addBall('demo', {
      innings: 1,
      over: 0,
      ballInOver: 1,
      runs: 6,
      batter: 'R. Sharma',
      bowler: 'M. Starc',
    });

    const line = await triggerAsyncCommentary('demo', ball);
    assert.ok(line.includes('SIX!'));

    const stored = await matchStore.getLastBall('demo');
    assert.equal(stored.commentary, line);

    await new Promise((r) => setTimeout(r, 30));
    const commMsg = messages.find((m) => m.type === 'commentary');
    assert.ok(commMsg);
    assert.equal(commMsg.seq, ball.seq);
    assert.equal(commMsg.text, line);

    ws.close();
    wsHub.close();
    await new Promise((resolve) => server.close(resolve));
  });
});
