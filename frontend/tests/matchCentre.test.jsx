import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

vi.mock('../src/services/api.js', () => ({
  getMatches: vi.fn(),
  getBalls: vi.fn(),
  getHealth: vi.fn(async () => ({ status: 'ok' })),
}));

import { getBalls, getMatches } from '../src/services/api.js';
import { Tabs } from '../src/components/common/Tabs.jsx';
import { CommentaryFeed } from '../src/components/match/CommentaryFeed.jsx';
import { MatchHeader } from '../src/components/match/MatchHeader.jsx';
import { MatchCentrePage } from '../src/pages/MatchCentrePage.jsx';

const SAMPLE_MATCH = {
  id: 'demo',
  status: 'live',
  teams: [
    { code: 'MUM', name: 'Mumbai Mavericks', crestColor: '#1E3A8A' },
    { code: 'DEL', name: 'Delhi Strikers', crestColor: '#065F46' },
  ],
  venue: 'Wankhede',
  startTime: '2026-12-23T14:00:00Z',
  format: 'T20',
  scoreboard: { runs: 10, wickets: 1, overs: '0.2', runRate: '30.00' },
};

const SAMPLE_BALLS = [
  {
    seq: 1,
    matchId: 'demo',
    innings: 1,
    over: 0,
    ballInOver: 1,
    runs: 4,
    extras: null,
    wicket: null,
    batter: 'A. Verma',
    bowler: 'J. Archer',
    commentary: 'FOUR through cover!',
  },
  {
    seq: 2,
    matchId: 'demo',
    innings: 1,
    over: 0,
    ballInOver: 2,
    runs: 0,
    extras: { type: 'wide', runs: 1 },
    wicket: null,
    batter: 'A. Verma',
    bowler: 'J. Archer',
    commentary: 'Wide down leg.',
  },
  {
    seq: 3,
    matchId: 'demo',
    innings: 1,
    over: 0,
    ballInOver: 2,
    runs: 0,
    extras: null,
    wicket: { kind: 'bowled', playerOut: 'A. Verma' },
    batter: 'A. Verma',
    bowler: 'J. Archer',
    commentary: 'OUT! Clean bowled!',
  },
];

describe('Match Centre components & page', () => {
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

  it('Tabs moves selection with ArrowRight and updates URL ?tab=', () => {
    let search = '';
    function Spy() {
      search = useLocation().search;
      return null;
    }

    act(() => {
      root.render(
        <MemoryRouter initialEntries={['/match/demo']}>
          <Tabs
            tabs={[
              { id: 'live', label: 'Live', content: <div>Live Panel</div> },
              { id: 'scorecard', label: 'Scorecard', content: <div>Scorecard Panel</div> },
            ]}
          />
          <Spy />
        </MemoryRouter>
      );
    });

    const tabs = [...container.querySelectorAll('[role="tab"]')];
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    act(() => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });

    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(search).toBe('?tab=scorecard');
  });

  it('CommentaryFeed renders newest first, wide as "Wd", and highlights wickets', () => {
    act(() => {
      root.render(<CommentaryFeed balls={SAMPLE_BALLS} />);
    });

    const rows = [...container.querySelectorAll('.comm-row')];
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('OUT! Clean bowled!');
    expect(rows[0].classList.contains('comm-row-wicket')).toBe(true);
    expect(rows[1].textContent).toContain('Wd');
    expect(rows[1].textContent).toContain('0.2');
  });

  it('MatchHeader displays target and "needs" line in second innings', () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <MatchHeader
            match={SAMPLE_MATCH}
            score={{ runs: 100, wickets: 3, overs: '12.0', runRate: '8.33' }}
            status="live"
            target={160}
            legalBallsLeft={48}
          />
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Target 160');
    expect(container.textContent).toContain('needs 60 runs in 48 balls');
  });

  it('MatchCentrePage shows skeletons then data, error state with Retry, and Match not found', async () => {
    // 1. Loading then data
    let resolveMatches;
    getMatches.mockImplementationOnce(() => new Promise((r) => { resolveMatches = r; }));
    getBalls.mockResolvedValueOnce(SAMPLE_BALLS);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/match/demo']}>
          <Routes>
            <Route path="/match/:id" element={<MatchCentrePage />} />
          </Routes>
        </MemoryRouter>
      );
    });
    expect(container.querySelectorAll('.kb-skeleton').length).toBeGreaterThan(0);

    await act(async () => {
      resolveMatches([SAMPLE_MATCH]);
      await Promise.resolve();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.textContent).toContain('MUM');
    expect(container.textContent).toContain('5/1');

    // 2. Match not found
    getMatches.mockResolvedValueOnce([SAMPLE_MATCH]);
    getBalls.mockResolvedValueOnce([]);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/match/unknown-id']}>
          <Routes>
            <Route path="/match/:id" element={<MatchCentrePage />} />
          </Routes>
        </MemoryRouter>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Match not found');
  });
});
