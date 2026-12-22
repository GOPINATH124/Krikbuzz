import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isLegalBall,
  calculateTotalRuns,
  calculateWickets,
  countLegalBalls,
  formatOvers,
  calculateRunRate,
  calculateRunsPerOver,
  computeScoreboard,
} from '../src/utils/scoring.js';

describe('Scoring utils', () => {
  it('wide and no-ball do not count as legal balls or advance overs', () => {
    const balls = [
      { over: 0, runs: 1, extras: null, wicket: null },
      { over: 0, runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null },
      { over: 0, runs: 4, extras: { type: 'no-ball', runs: 1 }, wicket: null },
      { over: 0, runs: 0, extras: { type: 'bye', runs: 2 }, wicket: null },
      { over: 0, runs: 2, extras: null, wicket: null },
    ];

    assert.equal(isLegalBall(balls[0]), true);
    assert.equal(isLegalBall(balls[1]), false);
    assert.equal(isLegalBall(balls[2]), false);
    assert.equal(isLegalBall(balls[3]), true);

    assert.equal(countLegalBalls(balls), 3);
    assert.equal(formatOvers(countLegalBalls(balls)), '0.3');
    // Total runs: 1 + (0+1) + (4+1) + (0+2) + 2 = 11
    assert.equal(calculateTotalRuns(balls), 11);
  });

  it('formats 75 legal balls as 12.3 overs', () => {
    assert.equal(formatOvers(0), '0.0');
    assert.equal(formatOvers(6), '1.0');
    assert.equal(formatOvers(75), '12.3');
  });

  it('computes run rate accurately', () => {
    assert.equal(calculateRunRate(0, 0), 0);
    assert.equal(calculateRunRate(36, 24), 9); // 36 runs in 4.0 overs
    assert.equal(calculateRunRate(15, 9), 10); // 15 runs in 1.3 overs
    assert.equal(calculateRunRate(25, 18), 8.33); // 25 runs in 3.0 overs
  });

  it('computes wickets, runs per over, and full scoreboard', () => {
    const balls = [
      { innings: 1, over: 0, runs: 4, extras: null, wicket: null },
      { innings: 1, over: 0, runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null },
      { innings: 1, over: 0, runs: 0, extras: null, wicket: { kind: 'bowled', playerOut: 'A' } },
      { innings: 1, over: 1, runs: 6, extras: null, wicket: null },
    ];

    assert.equal(calculateWickets(balls), 1);
    assert.deepEqual(calculateRunsPerOver(balls), { 0: 5, 1: 6 });

    const board = computeScoreboard(balls, 1);
    assert.equal(board.runs, 11);
    assert.equal(board.wickets, 1);
    assert.equal(board.legalBalls, 3);
    assert.equal(board.overs, '0.3');
    assert.equal(board.runRate, 22);
  });
});
