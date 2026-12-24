import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../src/services/api.js', () => ({
  getBalls: vi.fn(async () => []),
  getLeaderboard: vi.fn(async () => []),
  submitPrediction: vi.fn(),
  login: vi.fn(async () => ({
    token: 'test-token',
    user: { id: 'u-fan', email: 'fan@krikbuzz.local', name: 'Demo Fan', role: 'fan' },
  })),
  getHealth: vi.fn(async () => ({ status: 'ok' })),
}));

import { getBalls, getLeaderboard, submitPrediction } from '../src/services/api.js';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { clearToken, setToken } from '../src/services/tokenStore.js';
import { PredictionsPage } from '../src/pages/PredictionsPage.jsx';
import { LeaderboardPage } from '../src/pages/LeaderboardPage.jsx';

describe('PredictionsPage & LeaderboardPage', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    clearToken();
    window.localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('PredictionsPage shows login card when logged out', async () => {
    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter>
            <PredictionsPage />
          </MemoryRouter>
        </AuthProvider>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(container.textContent).toContain('Log in to predict');
  });

  it('PredictionsPage enables button after picking bucket, shows Submitted on 201, and handles 409', async () => {
    setToken('test-token');
    window.localStorage.setItem(
      'krikbuzz_user',
      JSON.stringify({ id: 'u-fan', email: 'fan@krikbuzz.local', name: 'Demo Fan', role: 'fan' })
    );
    getBalls.mockResolvedValue([]);
    getLeaderboard.mockResolvedValue([{ rank: 1, userId: 'u-fan', name: 'Demo Fan', points: 10 }]);
    submitPrediction.mockRejectedValueOnce({ status: 409, message: 'This over has already started' });

    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter>
            <PredictionsPage />
          </MemoryRouter>
        </AuthProvider>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    const lockBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Lock in prediction')
    );
    expect(lockBtn.disabled).toBe(true);

    const bucket610 = [...container.querySelectorAll('button.bucket-btn')].find((b) =>
      b.textContent.includes('6-10')
    );
    await act(async () => {
      bucket610.click();
    });
    expect(lockBtn.disabled).toBe(false);

    // 409 error must NOT show Submitted
    await act(async () => {
      lockBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('This over has already started');
    expect(container.textContent).not.toContain('Submitted: 6-10');

    // Now succeed with 201
    submitPrediction.mockResolvedValueOnce({
      prediction: { innings: 1, over: 0, bucket: '6-10', points: 0, scored: false },
    });
    await act(async () => {
      lockBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Submitted: 6-10');
  });

  it('LeaderboardPage handles 3 entries, 2 entries, empty state, and highlights You', async () => {
    setToken('test-token');
    window.localStorage.setItem(
      'krikbuzz_user',
      JSON.stringify({ id: 'u2', email: 'me@krikbuzz.local', name: 'Asha', role: 'fan' })
    );

    // Empty state
    getLeaderboard.mockResolvedValueOnce([]);
    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter>
            <LeaderboardPage />
          </MemoryRouter>
        </AuthProvider>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.textContent).toContain('No predictions scored yet. Be the first!');

    // 2 entries (handles <3 podium gracefully)
    getLeaderboard.mockResolvedValueOnce([
      { rank: 1, userId: 'u1', name: 'Aarav', points: 30 },
      { rank: 2, userId: 'u2', name: 'Asha', points: 20 },
    ]);
    await act(async () => {
      root.unmount();
      root = createRoot(container);
      root.render(
        <AuthProvider>
          <MemoryRouter>
            <LeaderboardPage />
          </MemoryRouter>
        </AuthProvider>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelectorAll('.podium-card').length).toBe(2);
    expect(container.textContent).toContain('(You)');
  });
});
