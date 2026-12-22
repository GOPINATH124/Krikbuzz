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
