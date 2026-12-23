import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { matchStore, resetMemoryMatches } from '../src/services/matchStore.js';
import { emitNextBall } from '../src/services/simulator.js';
import { RedisPubSubBridge } from '../src/services/pubsub.js';
import { WsHub, wsHub } from '../src/ws/hub.js';

describe('G2 Innings Summary & G1 Multi-instance Pub/Sub', () => {
  beforeEach(async () => {
    resetMemoryMatches();
    await matchStore.ensureDemoMatch();
  });

  afterEach(() => {
    wsHub.close();
  });

  it('G2: generates and broadcasts a 3-highlight innings summary when an innings ends', async () => {
    const server = http.createServer(createApp());
    wsHub.attach(server, { heartbeatMs: 60000 });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws?matchId=demo&since=0`);
    const messages = [];
    await new Promise((resolve) => {
      ws.on('message', (raw) => messages.push(JSON.parse(raw.toString())));
      ws.on('open', resolve);
    });

    for (let i = 0; i < 10; i += 1) {
      await emitNextBall('demo', {
        runs: 0,
        extras: null,
        wicket: { kind: 'bowled', playerOut: `Batter ${i}` },
      });
    }

    await new Promise((r) => setTimeout(r, 60));

    const match = await matchStore.findMatchById('demo');
    assert.equal(match.inningsSummaries.length, 1);
    assert.equal(match.inningsSummaries[0].highlights.length, 3);

    const summaryMsg = messages.find((m) => m.type === 'innings_summary');
    assert.ok(summaryMsg);
    assert.equal(summaryMsg.summary.highlights.length, 3);

    ws.close();
    wsHub.close();
    await new Promise((resolve) => server.close(resolve));
  });

  it('G1: RedisPubSubBridge works as a no-op without REDIS_URL and fans out across 2 hub instances', async () => {
    const noRedis = new RedisPubSubBridge();
    const connected = await noRedis.init(() => {}, '');
    assert.equal(connected, false);

    // Simulate two server instances (hubA & hubB) connected via a shared pub/sub bus
    const hubA = new WsHub();
    const hubB = new WsHub();
    const serverA = http.createServer(createApp());
    const serverB = http.createServer(createApp());
    hubA.attach(serverA, { heartbeatMs: 60000 });
    hubB.attach(serverB, { heartbeatMs: 60000 });

    await new Promise((r) => serverA.listen(0, '127.0.0.1', r));
    await new Promise((r) => serverB.listen(0, '127.0.0.1', r));

    const busSubscribers = [];
    const createMockBridge = (hub) => {
      const bridge = new RedisPubSubBridge();
      bridge.onRemoteEvent = (matchId, payload) => hub.deliverRemoteEvent(matchId, payload);
      busSubscribers.push(bridge);
      bridge.publish = async (matchId, payload) => {
        for (const sub of busSubscribers) {
          if (sub.instanceId !== bridge.instanceId) {
            sub.onRemoteEvent(matchId, payload);
          }
        }
      };
      return bridge;
    };

    hubA.setPubSub(createMockBridge(hubA));
    hubB.setPubSub(createMockBridge(hubB));

    const clientA = new WebSocket(`ws://127.0.0.1:${serverA.address().port}/ws?matchId=demo&since=0`);
    const clientB = new WebSocket(`ws://127.0.0.1:${serverB.address().port}/ws?matchId=demo&since=0`);
    const msgsA = [];
    const msgsB = [];

    await Promise.all([
      new Promise((r) => {
        clientA.on('message', (d) => msgsA.push(JSON.parse(d.toString())));
        clientA.on('open', r);
      }),
      new Promise((r) => {
        clientB.on('message', (d) => msgsB.push(JSON.parse(d.toString())));
        clientB.on('open', r);
      }),
    ]);

    await new Promise((r) => setTimeout(r, 30));

    // Instance A publishes a ball -> both Instance A's client and Instance B's client receive it
    hubA.publishBall('demo', {
      matchId: 'demo',
      seq: 1,
      innings: 1,
      over: 0,
      ballInOver: 1,
      runs: 4,
      extras: null,
      wicket: null,
      batter: 'R. Sharma',
      bowler: 'M. Starc',
      commentary: 'Four!',
    });

    await new Promise((r) => setTimeout(r, 40));

    assert.equal(msgsA.filter((m) => m.type === 'ball').length, 1);
    assert.equal(msgsB.filter((m) => m.type === 'ball').length, 1);
    assert.equal(msgsB.find((m) => m.type === 'ball').seq, 1);

    clientA.close();
    clientB.close();
    hubA.close();
    hubB.close();
    await Promise.all([
      new Promise((r) => serverA.close(r)),
      new Promise((r) => serverB.close(r)),
    ]);
  });
});
