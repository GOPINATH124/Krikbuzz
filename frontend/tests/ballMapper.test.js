import { describe, it, expect } from 'vitest';
import { normalizeBall } from '../src/utils/ballMapper.js';

describe('ballMapper.normalizeBall', () => {
  it('returns null when seq is missing or not an integer', () => {
    expect(normalizeBall(null)).toBeNull();
    expect(normalizeBall({})).toBeNull();
    expect(normalizeBall({ seq: 'abc' })).toBeNull();
    expect(normalizeBall({ seq: 1.5 })).toBeNull();
  });

  it('normalizes valid ball fields with safe defaults', () => {
    const ball = normalizeBall({
      seq: 7,
      matchId: 'demo',
      runs: 4,
      batsman: 'V. Kohli',
    });

    expect(ball).toEqual({
      type: 'ball',
      seq: 7,
      matchId: 'demo',
      innings: 1,
      over: 0,
      ballInOver: 1,
      runs: 4,
      extras: null,
      wicket: null,
      batter: 'V. Kohli',
      bowler: 'Bowler',
      commentary: '',
    });
  });
});
