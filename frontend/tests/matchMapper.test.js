import { describe, it, expect } from 'vitest';
import { groupMatches, mapMatch } from '../src/utils/matchMapper.js';

describe('matchMapper.js', () => {
  it('handles missing fields defensively with safe defaults', () => {
    const mapped = mapMatch({});
    expect(mapped.id).toBe('unknown');
    expect(mapped.status).toBe('upcoming');
    expect(mapped.score).toEqual({
      runs: 0,
      wickets: 0,
      overs: '0.0',
      runRate: '0.00',
    });
    expect(mapped.teams).toHaveLength(2);
    expect(typeof mapped.statusText).toBe('string');
  });

  it('formats runRate to 2 decimal places', () => {
    const mapped = mapMatch({
      id: 'demo',
      status: 'live',
      scoreboard: { runs: 100, wickets: 3, overs: '12.0', runRate: 8.3333 },
    });
    expect(mapped.score.runRate).toBe('8.33');
  });

  it('groups and sorts live (recent first), upcoming (soonest first), and completed (recent first)', () => {
    const list = [
      mapMatch({ id: 'u-late', status: 'upcoming', startTime: '2026-12-28T10:00:00Z' }),
      mapMatch({ id: 'u-soon', status: 'upcoming', startTime: '2026-12-25T10:00:00Z' }),
      mapMatch({ id: 'c-old', status: 'completed', startTime: '2026-12-18T10:00:00Z' }),
      mapMatch({ id: 'c-new', status: 'completed', startTime: '2026-12-22T10:00:00Z' }),
      mapMatch({ id: 'l-old', status: 'live', startTime: '2026-12-23T08:00:00Z' }),
      mapMatch({ id: 'l-new', status: 'live', startTime: '2026-12-23T12:00:00Z' }),
    ];

    const grouped = groupMatches(list);
    expect(grouped.live.map((m) => m.id)).toEqual(['l-new', 'l-old']);
    expect(grouped.upcoming.map((m) => m.id)).toEqual(['u-soon', 'u-late']);
    expect(grouped.completed.map((m) => m.id)).toEqual(['c-new', 'c-old']);
  });
});
