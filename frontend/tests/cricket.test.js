import { describe, it, expect } from 'vitest';
import {
  isLegalBall,
  totalRuns,
  totalWickets,
  countLegalBalls,
  formatOvers,
  runRate,
  runsPerOver,
} from '../src/utils/cricket.js';

describe('cricket.js scoring helpers', () => {
  it('excludes wides and no-balls from legal balls while counting their runs', () => {
    const balls = [
      { over: 0, runs: 4, extras: null, wicket: null },
      { over: 0, runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null },
      { over: 0, runs: 2, extras: { type: 'no-ball', runs: 1 }, wicket: null },
      { over: 0, runs: 0, extras: null, wicket: { kind: 'bowled', playerOut: 'Gill' } },
    ];

    expect(isLegalBall(balls[0])).toBe(true);
    expect(isLegalBall(balls[1])).toBe(false);
    expect(isLegalBall(balls[2])).toBe(false);
    expect(countLegalBalls(balls)).toBe(2);
    expect(formatOvers(2)).toBe('0.2');
    expect(totalRuns(balls)).toBe(8);
    expect(totalWickets(balls)).toBe(1);
    expect(runsPerOver(balls)).toEqual({ 0: 8 });
  });

  it('formats overs and computes run rate accurately', () => {
    expect(formatOvers(75)).toBe('12.3');
    expect(runRate(0, 0)).toBe(0);
    expect(runRate(36, 24)).toBe(9);
  });
});
