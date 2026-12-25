import assert from 'node:assert/strict';

const baseUrl = (process.argv[2] || 'http://localhost:4000').replace(/\/+$/, '');
const wsBase = baseUrl.replace(/^http/, 'ws');

async function main() {
  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  const health = await healthRes.json();
  assert.equal(healthRes.status, 200);
  assert.deepEqual(health, { status: 'ok' });
  console.log('PASS: GET /api/health -> {"status":"ok"}');

  // 2. Matches check
  const matchesRes = await fetch(`${baseUrl}/api/matches`);
  const matchesData = await matchesRes.json();
  const demo = (matchesData.matches || []).find((m) => (m.id || m._id) === 'demo');
  assert.ok(demo, 'demo match missing');
  console.log('PASS: GET /api/matches includes demo');

  // 3. WebSocket check (3 balls with increasing integer seq)
  const { WebSocket } = await import('ws');
  const firstBatch = [];
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`${wsBase}/ws?matchId=demo&since=0`);
    const timeout = setTimeout(() => reject(new Error('WS timeout waiting for 3 balls')), 15000);
    ws.on('error', reject);
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'ball') {
        firstBatch.push(msg.seq);
        if (firstBatch.length >= 3) {
          clearTimeout(timeout);
          ws.close();
          resolve();
        }
      }
    });
  });

  for (let i = 1; i < firstBatch.length; i += 1) {
    assert.ok(Number.isInteger(firstBatch[i]) && firstBatch[i] > firstBatch[i - 1]);
  }
  console.log(`PASS: WS delivered 3 balls in order: ${firstBatch.join(', ')}`);

  // 4. Reconnect with since=<firstSeq>
  const sinceSeq = firstBatch[0];
  const replayBatch = [];
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`${wsBase}/ws?matchId=demo&since=${sinceSeq}`);
    const timeout = setTimeout(() => reject(new Error('WS replay timeout')), 15000);
    ws.on('error', reject);
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'ball') {
        replayBatch.push(msg.seq);
        if (replayBatch.length >= 2) {
          clearTimeout(timeout);
          ws.close();
          resolve();
        }
      }
    });
  });

  assert.ok(replayBatch.every((s) => s > sinceSeq));
  assert.equal(new Set(replayBatch).size, replayBatch.length);
  console.log(`PASS: WS reconnect since=${sinceSeq} replayed without duplicates: ${replayBatch.join(', ')}`);
}

main().catch((err) => {
  console.error('FAIL:', err.message);
  process.exit(1);
});
