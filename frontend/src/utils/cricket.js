// Wides and no-balls add runs but do NOT advance legal ball count or overs.
export function isLegalBall(ball) {
  const extraType = ball?.extras?.type?.toLowerCase();
  return extraType !== 'wide' && extraType !== 'no-ball' && extraType !== 'noball';
}

export function totalRuns(balls = []) {
  return balls.reduce(
    (sum, ball) => sum + (ball?.runs || 0) + (ball?.extras?.runs || 0),
    0
  );
}

export function totalWickets(balls = []) {
  return balls.reduce((count, ball) => count + (ball?.wicket ? 1 : 0), 0);
}

export function countLegalBalls(balls = []) {
  return balls.reduce((count, ball) => count + (isLegalBall(ball) ? 1 : 0), 0);
}

// Format legal balls as overs, e.g. 75 -> "12.3".
export function formatOvers(legalBalls = 0) {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function runRate(runs = 0, legalBalls = 0) {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

export function runsPerOver(balls = []) {
  const map = {};
  for (const ball of balls) {
    const key = String(ball.over);
    map[key] = (map[key] || 0) + (ball?.runs || 0) + (ball?.extras?.runs || 0);
  }
  return map;
}
