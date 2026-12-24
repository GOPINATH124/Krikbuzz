import { describe, it, expect } from 'vitest';
import {
  isLegal,
  totalRuns,
  wickets,
  legalBallCount,
  formatOvers,
  runRate,
  requiredRate,
  overRuns,
  bucketForRuns,
  batterStats,
  bowlerStats,
  recentOvers,
  buildScorecard,
  buildBowling,
  currentBatters,
  partnership,
  boundaryCounts,
  topScorer,
  bestBowler,
  runRateByOver,
} from '../src/utils/cricket.js';

describe('cricket.js pure functions', () => {
  it('wide does not advance the over, and no-ball with 4 off the bat counts 5 runs', () => {
    const balls = [
      { over: 0, runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null, batter: 'A', bowler: 'B' },
      { over: 0, runs: 4, extras: { type: 'noball', runs: 1 }, wicket: null, batter: 'A', bowler: 'B' },
    ];

    expect(isLegal(balls[0])).toBe(false);
    expect(isLegal(balls[1])).toBe(false);
    expect(legalBallCount(balls)).toBe(0);
    expect(formatOvers(legalBallCount(balls))).toBe('0.0');
    expect(totalRuns(balls)).toBe(6);
    expect(overRuns(balls, 0)).toBe(6);
  });

  it('6 legal balls make 1.0 overs and runRate with zero balls returns "0.00"', () => {
    expect(runRate(0, 0)).toBe('0.00');

    const balls = Array.from({ length: 6 }, () => ({
      over: 0,
      runs: 1,
      extras: null,
      wicket: null,
    }));
    expect(legalBallCount(balls)).toBe(6);
    expect(formatOvers(6)).toBe('1.0');
    expect(runRate(6, 6)).toBe('6.00');
    expect(requiredRate(50, 20, 30)).toBe('6.00');
  });

  it('bucketForRuns handles 5/6 and 10/11 boundary edges', () => {
    expect(bucketForRuns(0)).toBe('0-5');
    expect(bucketForRuns(5)).toBe('0-5');
    expect(bucketForRuns(6)).toBe('6-10');
    expect(bucketForRuns(10)).toBe('6-10');
    expect(bucketForRuns(11)).toBe('11+');
  });

  it('batterStats excludes wides from ballsFaced and strike rate', () => {
    const balls = [
      { over: 0, runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null, batter: 'Kohli', bowler: 'Starc' },
      { over: 0, runs: 4, extras: null, wicket: null, batter: 'Kohli', bowler: 'Starc' },
      { over: 0, runs: 2, extras: null, wicket: null, batter: 'Kohli', bowler: 'Starc' },
    ];

    const stats = batterStats(balls, 'Kohli');
    expect(stats.runs).toBe(6);
    expect(stats.ballsFaced).toBe(2);
    expect(stats.fours).toBe(1);
    expect(stats.strikeRate).toBe('300.00');
  });

  it('bowlerStats, wickets, and recentOvers compute tokens cleanly', () => {
    const balls = [
      { over: 0, runs: 0, extras: null, wicket: null, batter: 'A', bowler: 'B' },
      { over: 0, runs: 4, extras: null, wicket: null, batter: 'A', bowler: 'B' },
      { over: 0, runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null, batter: 'A', bowler: 'B' },
      { over: 0, runs: 0, extras: null, wicket: { kind: 'bowled', playerOut: 'A' }, batter: 'A', bowler: 'B' },
    ];

    expect(wickets(balls)).toBe(1);
    const b = bowlerStats(balls, 'B');
    expect(b.overs).toBe('0.3');
    expect(b.wickets).toBe(1);
    expect(b.runsConceded).toBe(5);
    expect(recentOvers(balls, 1)).toEqual([['0', '4', 'Wd', 'W']]);
  });

  it('currentBatters swaps striker on odd run and end of over, wide does not swap', () => {
    const balls = [
      { innings: 1, over: 0, ballInOver: 1, runs: 1, extras: null, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 2, runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null, batter: 'B', bowler: 'X' },
    ];
    // After 1 run by A, B is on strike; wide does not swap striker back.
    expect(currentBatters(balls).striker).toBe('B');

    const fullOver = [
      { innings: 1, over: 0, ballInOver: 1, runs: 0, extras: null, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 2, runs: 0, extras: null, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 3, runs: 0, extras: null, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 4, runs: 0, extras: null, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 5, runs: 0, extras: null, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 6, runs: 0, extras: null, wicket: null, batter: 'A', bowler: 'X' },
    ];
    // End of over swaps striker from A to non-striker.
    expect(currentBatters(fullOver).striker).toBe(null);
  });

  it('buildScorecard handles no-ball + 4 (5 team, 4 batter), fall of wickets, and stats helpers', () => {
    const balls = [
      { innings: 1, over: 0, ballInOver: 1, runs: 4, extras: { type: 'noball', runs: 1 }, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 1, runs: 6, extras: null, wicket: null, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 2, runs: 0, extras: null, wicket: { kind: 'bowled', playerOut: 'A' }, batter: 'A', bowler: 'X' },
      { innings: 1, over: 0, ballInOver: 3, runs: 2, extras: null, wicket: null, batter: 'B', bowler: 'X' },
    ];

    const sc = buildScorecard(balls, 1);
    expect(sc.total.runs).toBe(13);
    expect(sc.batters[0].runs).toBe(10); // 4 off no-ball + 6
    expect(sc.extras.noballs).toBe(1);
    expect(sc.fallOfWickets).toEqual([{ wicketNo: 1, score: 11, over: '0.2', batter: 'A' }]);

    const bowl = buildBowling(balls, 1);
    expect(bowl[0].overs).toBe('0.3');
    expect(bowl[0].wickets).toBe(1);

    expect(partnership(balls)).toEqual({ runs: 2, balls: 1 });
    expect(boundaryCounts(balls)).toEqual({ fours: 1, sixes: 1 });
    expect(topScorer(balls).name).toBe('A');
    expect(bestBowler(balls).name).toBe('X');
    expect(runRateByOver(balls, 1)).toEqual([{ over: 1, runs: 13, runRate: 26 }]);
  });
});
