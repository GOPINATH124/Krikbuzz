import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.mock('../src/config/env.js', () => ({
  API_URL: 'http://localhost:4000',
  WS_URL: 'ws://localhost:4000',
  USE_MOCK: true,
}));

import { mergeBallsUnique, useMatchFeed } from '../src/hooks/useMatchFeed.js';
import { resetMockState, setMockDelay } from '../src/services/mockApi.js';

describe('useMatchFeed & mergeBallsUnique', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.useFakeTimers();
    resetMockState();
    setMockDelay(0);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.useRealTimers();
  });

  it('mergeBallsUnique ignores duplicates with seq <= lastSeq and keeps ascending order', () => {
    const existing = [{ seq: 1 }, { seq: 2 }];
    const merged = mergeBallsUnique(existing, [{ seq: 2 }, { seq: 4 }, { seq: 3 }, { seq: 3 }]);
    expect(merged.map((b) => b.seq)).toEqual([1, 2, 3, 4]);
  });

  it('increases seq over time and replays missed balls in order after simulateDisconnect', async () => {
    let latest;
    function Harness() {
      latest = useMatchFeed('demo', { intervalMs: 1000 });
      return null;
    }

    await act(async () => {
      root.render(<Harness />);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });

    expect(latest.status).toBe('live');
    expect(latest.lastSeq).toBe(90);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(latest.lastSeq).toBe(91);

    // Pause for 2500ms while 2 balls (92, 93) are emitted during disconnect
    await act(async () => {
      latest.simulateDisconnect(2500);
    });
    expect(latest.status).toBe('reconnecting');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(latest.status).toBe('live');
    expect(latest.lastSeq).toBe(93);
    const tail = latest.balls.slice(-4).map((b) => b.seq);
    expect(tail).toEqual([90, 91, 92, 93]);
  });
});
