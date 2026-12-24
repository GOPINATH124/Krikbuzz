import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';

vi.mock('../src/services/api.js', () => ({
  getMatches: vi.fn(),
  getHealth: vi.fn(async () => ({ status: 'ok' })),
}));

import { getMatches } from '../src/services/api.js';
import { HomePage } from '../src/pages/HomePage.jsx';
import { LiveMatchesPage } from '../src/pages/LiveMatchesPage.jsx';

const SAMPLE_MATCHES = [
  {
    id: 'demo',
    status: 'live',
    teams: {
      home: { code: 'MUM', name: 'Mumbai Mavericks', color: '#1E3A8A' },
      away: { code: 'DEL', name: 'Delhi Strikers', color: '#065F46' },
    },
    venue: 'Wankhede',
    startTime: '2026-12-23T14:00:00Z',
    format: 'T20',
    scoreboard: { runs: 159, wickets: 8, overs: '18.2', runRate: '8.67' },
  },
  {
    id: 'up-1',
    status: 'upcoming',
    teams: {
      home: { code: 'BLR', name: 'Bengaluru Royals', color: '#7C2D12' },
      away: { code: 'CHE', name: 'Chennai Chargers', color: '#B45309' },
    },
    venue: 'Chinnaswamy',
    startTime: '2026-12-25T14:00:00Z',
    format: 'T20',
  },
  {
    id: 'c-1',
    status: 'completed',
    teams: {
      home: { code: 'KOL', name: 'Kolkata Knights', color: '#4C1D95' },
      away: { code: 'HYD', name: 'Hyderabad Sunrisers', color: '#C2410C' },
    },
    venue: 'Eden Gardens',
    startTime: '2026-12-20T14:00:00Z',
    format: 'T20',
    resultText: 'Kolkata Knights won by 10 runs',
  },
];

describe('HomePage & LiveMatchesPage', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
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

  it('HomePage shows skeletons while loading, then renders featured demo match', async () => {
    let resolveFn;
    getMatches.mockImplementationOnce(
      () => new Promise((resolve) => { resolveFn = resolve; })
    );

    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      );
    });

    expect(container.querySelectorAll('.kb-skeleton').length).toBeGreaterThan(0);

    await act(async () => {
      resolveFn(SAMPLE_MATCHES);
      await Promise.resolve();
    });

    expect(container.textContent).toContain('159/8');
    expect(container.textContent).toContain('MUM');
    expect(container.textContent).toContain('DEL');
  });

  it('HomePage shows "No live matches right now" when no live matches exist', async () => {
    getMatches.mockResolvedValueOnce([SAMPLE_MATCHES[1], SAMPLE_MATCHES[2]]);

    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(container.textContent).toContain('No live matches right now');
  });

  it('HomePage shows error state and Retry reloads data', async () => {
    getMatches
      .mockRejectedValueOnce({ status: 0, message: 'Cannot reach the server' })
      .mockResolvedValueOnce(SAMPLE_MATCHES);

    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(container.textContent).toContain('Cannot reach the server');
    const retryBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Retry')
    );
    expect(retryBtn).toBeTruthy();

    await act(async () => {
      retryBtn.click();
      await Promise.resolve();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(getMatches).toHaveBeenCalledTimes(2);
    expect(container.textContent).toContain('159/8');
  });

  it('LiveMatchesPage filters by chip and keeps the filter in the URL', async () => {
    getMatches.mockResolvedValueOnce(SAMPLE_MATCHES);

    let currentSearch = '';
    function LocationSpy() {
      const loc = useLocation();
      currentSearch = loc.search;
      return null;
    }

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/live']}>
          <LiveMatchesPage />
          <LocationSpy />
        </MemoryRouter>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    const completedChip = [...container.querySelectorAll('button.kb-chip')].find((b) =>
      b.textContent.includes('Completed')
    );
    await act(async () => {
      completedChip.click();
    });

    expect(currentSearch).toBe('?filter=completed');
    expect(completedChip.getAttribute('aria-pressed')).toBe('true');
    expect(container.textContent).toContain('Kolkata Knights won by 10 runs');
  });
});
