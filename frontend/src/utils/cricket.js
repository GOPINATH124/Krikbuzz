// Wides and no-balls do NOT advance legal ball count; byes and leg-byes ARE legal.
export function isLegal(ball) {
  const extraType = ball?.extras?.type?.toLowerCase();
  return extraType !== 'wide' && extraType !== 'noball' && extraType !== 'no-ball';
}

export function totalRuns(balls = []) {
  return balls.reduce(
    (sum, ball) => sum + (ball?.runs || 0) + (ball?.extras?.runs || 0),
    0
  );
}

export function wickets(balls = []) {
  return balls.reduce((count, ball) => count + (ball?.wicket ? 1 : 0), 0);
}

export function legalBallCount(balls = []) {
  return balls.reduce((count, ball) => count + (isLegal(ball) ? 1 : 0), 0);
}

export function formatOvers(legalBalls = 0) {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function runRate(runs = 0, legalBalls = 0) {
  if (legalBalls <= 0) return '0.00';
  return ((runs * 6) / legalBalls).toFixed(2);
}

export function requiredRate(target = 0, runs = 0, legalBallsLeft = 0) {
  const needed = Math.max(0, target - runs);
  if (needed === 0) return '0.00';
  if (legalBallsLeft <= 0) return '0.00';
  return ((needed * 6) / legalBallsLeft).toFixed(2);
}

export function overRuns(balls = [], over) {
  return balls
    .filter((b) => b.over === over)
    .reduce((sum, b) => sum + (b?.runs || 0) + (b?.extras?.runs || 0), 0);
}

export function bucketForRuns(runs = 0) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function batterStats(balls = [], name) {
  const faced = balls.filter((b) => b.batter === name);
  let runs = 0;
  let ballsFaced = 0;
  let fours = 0;
  let sixes = 0;

  for (const ball of faced) {
    const extraType = ball?.extras?.type?.toLowerCase();
    // Wides do not count as balls faced by the batter.
    if (extraType !== 'wide') {
      ballsFaced += 1;
    }
    runs += ball?.runs || 0;
    if (ball?.runs === 4) fours += 1;
    if (ball?.runs === 6) sixes += 1;
  }

  const strikeRate = ballsFaced > 0 ? ((runs * 100) / ballsFaced).toFixed(2) : '0.00';
  return { name, runs, ballsFaced, fours, sixes, strikeRate };
}

export function bowlerStats(balls = [], name) {
  const bowled = balls.filter((b) => b.bowler === name);
  let legal = 0;
  let runsConceded = 0;
  let wicketsTaken = 0;
  const byOver = new Map();

  for (const ball of bowled) {
    if (isLegal(ball)) legal += 1;
    const extraType = ball?.extras?.type?.toLowerCase();
    // Byes and leg-byes do not count against the bowler's runs conceded.
    const bowlerRuns =
      (ball?.runs || 0) +
      (extraType === 'wide' || extraType === 'noball' || extraType === 'no-ball'
        ? ball?.extras?.runs || 0
        : 0);
    runsConceded += bowlerRuns;

    if (ball?.wicket && ball.wicket.kind !== 'run out') {
      wicketsTaken += 1;
    }

    const overList = byOver.get(ball.over) || [];
    overList.push({ legal: isLegal(ball), runs: bowlerRuns });
    byOver.set(ball.over, overList);
  }

  let maidens = 0;
  for (const deliveries of byOver.values()) {
    const legalInOver = deliveries.filter((d) => d.legal).length;
    const runsInOver = deliveries.reduce((s, d) => s + d.runs, 0);
    if (legalInOver === 6 && runsInOver === 0) maidens += 1;
  }

  const overs = formatOvers(legal);
  const economy = legal > 0 ? ((runsConceded * 6) / legal).toFixed(2) : '0.00';
  return { name, overs, maidens, runsConceded, wickets: wicketsTaken, economy };
}

function ballToToken(ball) {
  if (ball?.wicket) return 'W';
  const extraType = ball?.extras?.type?.toLowerCase();
  if (extraType === 'wide') return 'Wd';
  if (extraType === 'noball' || extraType === 'no-ball') return 'Nb';
  return String(ball?.runs ?? 0);
}

export function recentOvers(balls = [], n = 3) {
  const grouped = new Map();
  for (const ball of balls) {
    const list = grouped.get(ball.over) || [];
    list.push(ballToToken(ball));
    grouped.set(ball.over, list);
  }
  const sortedOvers = [...grouped.keys()].sort((a, b) => a - b).slice(-n);
  return sortedOvers.map((over) => grouped.get(over));
}
