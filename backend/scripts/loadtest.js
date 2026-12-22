import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';
import { createApp } from '../src/app.js';
import { matchStore } from '../src/services/matchStore.js';
import { emitNextBall } from '../src/services/simulator.js';
import { wsHub } from '../src/ws/hub.js';

const CLIENT_COUNT = 50;
const BALL_COUNT = 10;

async function connectClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const state = { ws, hello: false, seqs: [], timestamps: new Map() };

    ws.on('error', reject);
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'hello') {
        state.hello = true;
      } else if (msg.type === 'ball') {
        state.seqs.push(msg.seq);
        state.timestamps.set(msg.seq, Date.now());
      }
    });
    ws.on('open', () => resolve(state));
  });
}

async function waitFor(conditionFn, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (conditionFn()) return;
    await new Promise((r) => setTimeout(r, 15));
  }
  throw new Error('Timed out waiting for condition');
}

async function main() {
  await matchStore.ensureDemoMatch();
  const app = createApp();
  const server = http.createServer(app);
  wsHub.attach(server);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseWs = `ws://127.0.0.1:${port}/ws`;

  console.log(`[loadtest] Opening ${CLIENT_COUNT} WebSocket clients...`);
  const clients = await Promise.all(
    Array.from({ length: CLIENT_COUNT }, () => connectClient(`${baseWs}?matchId=demo&since=0`))
  );

  await waitFor(() => clients.every((c) => c.hello));

  const emittedAt = new Map();
  for (let i = 0; i < BALL_COUNT; i += 1) {
    const now = Date.now();
    const ball = await emitNextBall('demo', { runs: 1, extras: null, wicket: null });
    emittedAt.set(ball.seq, now);
  }

  await waitFor(() => clients.every((c) => c.seqs.length === BALL_COUNT), 2000);

  const expectedSeqs = Array.from({ length: BALL_COUNT }, (_, i) => i + 1);
  let maxLatencyMs = 0;

  for (const client of clients) {
    assert.deepEqual(client.seqs, expectedSeqs, 'Client received out-of-order or duplicate seqs');
    for (const seq of expectedSeqs) {
      const latency = client.timestamps.get(seq) - emittedAt.get(seq);
      if (latency > maxLatencyMs) maxLatencyMs = latency;
      assert.ok(latency < 1000, `Latency ${latency}ms exceeded 1000ms for seq ${seq}`);
    }
  }

  console.log(
    `[loadtest] PASS: ${CLIENT_COUNT} clients received ${BALL_COUNT} balls in order, 0 duplicates, max latency=${maxLatencyMs}ms`
  );

  // Reconnect test with since=5
  const reconnectClient = await connectClient(`${baseWs}?matchId=demo&since=5`);
  await emitNextBall('demo', { runs: 4, extras: null, wicket: null }); // seq 11
  await emitNextBall('demo', { runs: 6, extras: null, wicket: null }); // seq 12

  await waitFor(() => reconnectClient.seqs.length === 7, 2000);
  assert.deepEqual(reconnectClient.seqs, [6, 7, 8, 9, 10, 11, 12]);
  console.log('[loadtest] PASS: Reconnect with since=5 received [6..12] with no duplicates');

  for (const c of clients) c.ws.close();
  reconnectClient.ws.close();
  wsHub.close();
  server.close();
}

main().catch((err) => {
  console.error('[loadtest] FAILED:', err);
  process.exit(1);
});
