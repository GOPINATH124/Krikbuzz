import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { matchStore, resetMemoryMatches } from '../src/services/matchStore.js';
import { emitNextBall } from '../src/services/simulator.js';
import { wsHub } from '../src/ws/hub.js';

let server;
let wsUrl;

async function openWs(query) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${wsUrl}?${query}`);
    const messages = [];
    ws.on('error', reject);
    ws.on('message', (raw) => messages.push(JSON.parse(raw.toString())));
    ws.on('open', () => resolve({ ws, messages }));
  });
}

async function waitFor(fn, timeoutMs = 2000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error('Timed out waiting for WebSocket messages');
}

describe('WebSocket /ws replay and live broadcast', () => {
  beforeEach(async () => {
    resetMemoryMatches();
    await matchStore.ensureDemoMatch();
    const app = createApp();
    server = http.createServer(app);
    wsHub.attach(server, { heartbeatMs: 60000 });

    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        wsUrl = `ws://127.0.0.1:${server.address().port}/ws`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    wsHub.close();
    await new Promise((resolve) => server.close(resolve));
  });

  it('sends hello on connect and replays missed balls in ascending seq order', async () => {
    await emitNextBall('demo', { runs: 1, extras: null, wicket: null });
    await emitNextBall('demo', { runs: 4, extras: null, wicket: null });
    await emitNextBall('demo', { runs: 6, extras: null, wicket: null });

    const { ws, messages } = await openWs('matchId=demo&since=0');
    await waitFor(() => messages.length === 4);
    ws.close();

    assert.equal(messages[0].type, 'hello');
    assert.deepEqual(
      messages.slice(1).map((m) => m.seq),
      [1, 2, 3]
    );
    assert.ok(messages.slice(1).every((m) => m.type === 'ball'));
  });

  it('avoids duplicates when live balls arrive during replay', async () => {
    await emitNextBall('demo', { runs: 1, extras: null, wicket: null });

    // Simulate slow DB query during replay so a live ball is published mid-replay
    const originalGetBallsSince = matchStore.getBallsSince.bind(matchStore);
    matchStore.getBallsSince = async (matchId, since) => {
      await new Promise((r) => setTimeout(r, 40));
      return originalGetBallsSince(matchId, since);
    };

    try {
      const { ws, messages } = await openWs('matchId=demo&since=0');
      // Publish seq=2 while getBallsSince is still awaiting
      await new Promise((r) => setTimeout(r, 15));
      await emitNextBall('demo', { runs: 2, extras: null, wicket: null });

      await waitFor(() => messages.length === 3);
      ws.close();

      const seqs = messages.slice(1).map((m) => m.seq);
      assert.deepEqual(seqs, [1, 2]);
    } finally {
      matchStore.getBallsSince = originalGetBallsSince;
    }
  });

  it('reconnects with since=N and receives only seq > N plus new live balls', async () => {
    await emitNextBall('demo', { runs: 1, extras: null, wicket: null });
    await emitNextBall('demo', { runs: 2, extras: null, wicket: null });
    await emitNextBall('demo', { runs: 3, extras: null, wicket: null });

    const { ws, messages } = await openWs('matchId=demo&since=2');
    await waitFor(() => messages.length === 2); // hello + seq 3

    await emitNextBall('demo', { runs: 4, extras: null, wicket: null }); // seq 4
    await waitFor(() => messages.length === 3);
    ws.close();

    assert.equal(messages[0].type, 'hello');
    assert.deepEqual(
      messages.slice(1).map((m) => m.seq),
      [3, 4]
    );
  });
});
