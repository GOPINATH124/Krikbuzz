import { legalBallCount } from './cricket.js';

export const BUCKETS = ['0-5', '6-10', '11+'];

export function bucketForRuns(runs = 0) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

// 10 points for exact bucket, 3 for adjacent bucket, 0 otherwise (0-5 vs 11+ is 0).
export function scorePrediction(chosen, actualRuns) {
  const actualBucket = bucketForRuns(actualRuns);
  const chosenIdx = BUCKETS.indexOf(chosen);
  const actualIdx = BUCKETS.indexOf(actualBucket);
  if (chosenIdx === -1 || actualIdx === -1) return 0;

  const diff = Math.abs(chosenIdx - actualIdx);
  if (diff === 0) return 10;
  if (diff === 1) return 3;
  return 0;
}

/**
 * Returns info about the next over fans can predict.
 * If the current over has 0 legal balls bowled yet, that over is open;
 * otherwise the next over after it is open.
 */
export function nextOver(balls = []) {
  const innings = balls.length > 0 ? balls[balls.length - 1].innings || 1 : 1;
  const inningsBalls = balls.filter((b) => (b.innings || 1) === innings);
  const legal = legalBallCount(inningsBalls);
  const currentOver = Math.floor(legal / 6);
  const legalBallsBowled = legal % 6;
  const legalBallsLeft = 6 - legalBallsBowled;

  // An over with 0 legal balls bowled has not started yet.
  if (legalBallsBowled === 0) {
    return {
      innings,
      over: currentOver,
      legalBallsBowled: 0,
      legalBallsLeft: 6,
      locked: false,
    };
  }

  return {
    innings,
    over: currentOver + 1,
    legalBallsBowled,
    legalBallsLeft,
    locked: false,
  };
}

/**
 * Returns "open" | "locked" | "scored" for a specific (innings, over).
 */
export function overStatus(balls = [], innings = 1, over = 0) {
  const overBalls = balls.filter((b) => (b.innings || 1) === innings && b.over === over);
  const legal = legalBallCount(overBalls);
  if (legal >= 6) return 'scored';
  if (legal > 0) return 'locked';
  return 'open';
}
