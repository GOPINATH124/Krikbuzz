import { describe, it, expect } from 'vitest';
import {
  BUCKETS,
  bucketForRuns,
  nextOver,
  overStatus,
  scorePrediction,
} from '../src/utils/predictions.js';

describe('predictions.js pure helpers', () => {
  it('bucketForRuns handles 5/6 and 10/11 boundary edges', () => {
    expect(BUCKETS).toEqual(['0-5', '6-10', '11+']);
    expect(bucketForRuns(0)).toBe('0-5');
    expect(bucketForRuns(5)).toBe('0-5');
    expect(bucketForRuns(6)).toBe('6-10');
    expect(bucketForRuns(10)).toBe('6-10');
    expect(bucketForRuns(11)).toBe('11+');
  });

  it('scorePrediction awards 10 exact, 3 adjacent, and 0 for 0-5 vs 11+', () => {
    expect(scorePrediction('0-5', 4)).toBe(10);
    expect(scorePrediction('0-5', 7)).toBe(3);
    expect(scorePrediction('0-5', 11)).toBe(0);

    expect(scorePrediction('6-10', 9)).toBe(10);
    expect(scorePrediction('6-10', 5)).toBe(3);
    expect(scorePrediction('6-10', 15)).toBe(3);

    expect(scorePrediction('11+', 14)).toBe(10);
    expect(scorePrediction('11+', 10)).toBe(3);
    expect(scorePrediction('11+', 0)).toBe(0);
  });

  it('wide does not start or finish an over; 6 legal balls complete the over', () => {
    const onlyWide = [{ innings: 1, over: 0, extras: { type: 'wide', runs: 1 }, runs: 0 }];
    expect(overStatus(onlyWide, 1, 0)).toBe('open');
    expect(nextOver(onlyWide).over).toBe(0);

    const fiveLegalPlusWide = [
      ...Array.from({ length: 5 }, () => ({ innings: 1, over: 0, extras: null, runs: 1 })),
      { innings: 1, over: 0, extras: { type: 'wide', runs: 1 }, runs: 0 },
    ];
    expect(overStatus(fiveLegalPlusWide, 1, 0)).toBe('locked');
    expect(nextOver(fiveLegalPlusWide).over).toBe(1);

    const sixLegal = [
      ...fiveLegalPlusWide,
      { innings: 1, over: 0, extras: null, runs: 2 },
    ];
    expect(overStatus(sixLegal, 1, 0)).toBe('scored');
    expect(nextOver(sixLegal).over).toBe(1);
  });
});
