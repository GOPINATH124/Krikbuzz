import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MatchSocket } from '../src/services/matchSocket.js';

class FakeWebSocket {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.onopen = null;
    this.onmessage = null;
    this.onerror = null;
    this.onclose = null;
    FakeWebSocket.instances.push(this);
  }
  emitOpen() {
    this.readyState = 1;
    this.onopen?.();
  }
  emitMessage(data) {
    this.onmessage?.({ data: typeof data === 'string' ? data : JSON.stringify(data) });
  }
  close(code = 1000) {
    this.readyState = 3;
    this.onclose?.({ code });
  }
}

describe('MatchSocket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ignores bad JSON and duplicate seq, applies pending commentary, and reconnects with latest lastSeq', async () => {
    const receivedBalls = [];
    const statuses = [];
    const socket = new MatchSocket({
      wsUrl: 'ws://localhost:4000',
      matchId: 'demo',
      initialSeq: 2,
      WebSocketImpl: FakeWebSocket,
      onStatusChange: (s) => statuses.push(s),
    });

    socket.subscribe('ball', (b) => receivedBalls.push(b));
    socket.connect();

    const ws1 = FakeWebSocket.instances[0];
    expect(ws1.url).toBe('ws://localhost:4000/ws?matchId=demo&since=2');

    ws1.emitOpen();
    ws1.emitMessage({ type: 'hello' });
    expect(statuses.at(-1)).toBe('live');

    // Bad JSON ignored
    ws1.emitMessage('{not-valid-json');

    // Commentary arrives before ball seq 3
    ws1.emitMessage({ type: 'commentary', seq: 3, text: 'Huge SIX!' });

    // Duplicate seq 2 ignored
    ws1.emitMessage({ type: 'ball', seq: 2, runs: 1 });
    ws1.emitMessage({ type: 'ball', seq: 3, runs: 6 });

    await Promise.resolve();
    expect(receivedBalls).toHaveLength(1);
    expect(receivedBalls[0].seq).toBe(3);
    expect(receivedBalls[0].commentary).toBe('Huge SIX!');

    // Drop connection -> reconnect uses since=3
    ws1.close(1006);
    expect(statuses.at(-1)).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(1500);

    const ws2 = FakeWebSocket.instances[1];
    expect(ws2.url).toBe('ws://localhost:4000/ws?matchId=demo&since=3');

    // close() stops future reconnects
    socket.close();
    await vi.advanceTimersByTimeAsync(15000);
    expect(FakeWebSocket.instances).toHaveLength(2);
  });

  it('triggers REST fallback on a seq gap and emits missing balls in order', async () => {
    const fetchMissingBalls = vi.fn(async () => [
      { seq: 2, runs: 1 },
      { seq: 3, runs: 4 },
    ]);
    const received = [];
    const socket = new MatchSocket({
      wsUrl: 'ws://localhost:4000',
      matchId: 'demo',
      initialSeq: 1,
      fetchMissingBalls,
      WebSocketImpl: FakeWebSocket,
    });
    socket.subscribe('ball', (b) => received.push(b.seq));
    socket.connect();

    const ws = FakeWebSocket.instances[0];
    ws.emitOpen();
    // Jump from lastSeq=1 to seq=4 -> gap!
    ws.emitMessage({ type: 'ball', seq: 4, runs: 2 });

    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(fetchMissingBalls).toHaveBeenCalledWith('demo', 1);
    expect(received).toEqual([2, 3, 4]);
    socket.close();
  });
});
