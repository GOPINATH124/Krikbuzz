// Wides and no-balls do NOT count as legal deliveries toward an over.
export function isLegalBall(ball) {
  const extraType = ball?.extras?.type?.toLowerCase();
  return extraType !== 'wide' && extraType !== 'no-ball' && extraType !== 'noball';
}

export function calculateTotalRuns(balls = []) {
  return balls.reduce(
    (sum, ball) => sum + (ball?.runs || 0) + (ball?.extras?.runs || 0),
    0
  );
}

export function calculateWickets(balls = []) {
  return balls.reduce((count, ball) => count + (ball?.wicket ? 1 : 0), 0);
}

export function countLegalBalls(balls = []) {
  return balls.reduce((count, ball) => count + (isLegalBall(ball) ? 1 : 0), 0);
}

// Format legal ball count into cricket overs notation, e.g., 75 -> "12.3".
export function formatOvers(legalBalls = 0) {
  const completedOvers = Math.floor(legalBalls / 6);
  const ballsInOver = legalBalls % 6;
  return `${completedOvers}.${ballsInOver}`;
}

// Run rate = runs per over = totalRuns / (legalBalls / 6).
export function calculateRunRate(totalRuns = 0, legalBalls = 0) {
  if (legalBalls <= 0) return 0;
  return Number(((totalRuns * 6) / legalBalls).toFixed(2));
}

// Aggregate total runs (bat + extras) per over number.
export function calculateRunsPerOver(balls = []) {
  const perOver = {};
  for (const ball of balls) {
    const overKey = String(ball.over);
    const ballTotal = (ball?.runs || 0) + (ball?.extras?.runs || 0);
    perOver[overKey] = (perOver[overKey] || 0) + ballTotal;
  }
  return perOver;
}

export const VALID_BUCKETS = ['0-5', '6-10', '11+'];

export function getBucketForRuns(runs = 0) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

// 10 points for exact bucket, 3 for adjacent bucket, 0 otherwise.
export function scorePrediction(predictedBucket, actualRuns) {
  const actualBucket = getBucketForRuns(actualRuns);
  const predIdx = VALID_BUCKETS.indexOf(predictedBucket);
  const actualIdx = VALID_BUCKETS.indexOf(actualBucket);
  if (predIdx === -1 || actualIdx === -1) return 0;

  const distance = Math.abs(predIdx - actualIdx);
  if (distance === 0) return 10;
  if (distance === 1) return 3;
  return 0;
}

export function computeScoreboard(balls = [], innings = null) {
  const filtered =
    innings === null ? balls : balls.filter((b) => b.innings === innings);

  const runs = calculateTotalRuns(filtered);
  const wickets = calculateWickets(filtered);
  const legalBalls = countLegalBalls(filtered);
  const overs = formatOvers(legalBalls);
  const runRate = calculateRunRate(runs, legalBalls);
  const runsPerOver = calculateRunsPerOver(filtered);

  return {
    innings,
    runs,
    wickets,
    legalBalls,
    overs,
    runRate,
    runsPerOver,
  };
}
