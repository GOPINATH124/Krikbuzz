// Wides and no-balls do NOT advance legal ball count; byes and leg-byes ARE legal.
export function isLegal(ball) {
  const extraType = ball?.extras?.type?.toLowerCase();
  return extraType !== 'wide' && extraType !== 'noball' && extraType !== 'no-ball';
}

export function ballsForInnings(balls = [], innings = 1) {
  return balls.filter((b) => (b.innings || 1) === innings);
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
  if (needed === 0 || legalBallsLeft <= 0) return '0.00';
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

function formatDismissal(wicket, bowler) {
  if (!wicket) return 'not out';
  const kind = (wicket.kind || 'out').toLowerCase();
  if (kind === 'bowled') return `b ${bowler}`;
  if (kind === 'lbw') return `lbw b ${bowler}`;
  if (kind === 'caught') return `c & b ${bowler}`;
  if (kind === 'run out') return 'run out';
  return `${kind} b ${bowler}`;
}

export function buildScorecard(balls = [], innings = 1) {
  const list = ballsForInnings(balls, innings);
  const batterMap = new Map();
  const extras = { wides: 0, noballs: 0, byes: 0, legbyes: 0, total: 0 };
  const fallOfWickets = [];

  let runningRuns = 0;
  let runningWickets = 0;
  let runningLegal = 0;

  for (const ball of list) {
    const batterName = ball.batter || 'Batter';
    if (!batterMap.has(batterName)) {
      batterMap.set(batterName, {
        name: batterName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: '0.00',
        dismissal: 'not out',
      });
    }

    const entry = batterMap.get(batterName);
    const extraType = ball?.extras?.type?.toLowerCase();
    const extraRuns = ball?.extras?.runs || 0;

    if (extraType === 'wide') {
      extras.wides += extraRuns;
      extras.total += extraRuns;
    } else if (extraType === 'noball' || extraType === 'no-ball') {
      extras.noballs += extraRuns;
      extras.total += extraRuns;
      entry.balls += 1;
    } else if (extraType === 'bye') {
      extras.byes += extraRuns;
      extras.total += extraRuns;
      entry.balls += 1;
    } else if (extraType === 'legbye' || extraType === 'leg-bye') {
      extras.legbyes += extraRuns;
      extras.total += extraRuns;
      entry.balls += 1;
    } else {
      entry.balls += 1;
    }

    // Bat runs always go to the batter (including off a no-ball).
    entry.runs += ball?.runs || 0;
    if (ball?.runs === 4) entry.fours += 1;
    if (ball?.runs === 6) entry.sixes += 1;

    runningRuns += (ball?.runs || 0) + extraRuns;
    if (isLegal(ball)) runningLegal += 1;

    if (ball?.wicket) {
      runningWickets += 1;
      const outName = ball.wicket.playerOut || batterName;
      if (!batterMap.has(outName)) {
        batterMap.set(outName, {
          name: outName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: '0.00',
          dismissal: 'not out',
        });
      }
      batterMap.get(outName).dismissal = formatDismissal(ball.wicket, ball.bowler || 'Bowler');
      fallOfWickets.push({
        wicketNo: runningWickets,
        score: runningRuns,
        over: formatOvers(runningLegal),
        batter: outName,
      });
    }
  }

  const batters = [...batterMap.values()].map((b) => ({
    ...b,
    strikeRate: b.balls > 0 ? ((b.runs * 100) / b.balls).toFixed(2) : '0.00',
  }));

  return {
    batters,
    extras,
    total: {
      runs: runningRuns,
      wickets: runningWickets,
      overs: formatOvers(runningLegal),
    },
    fallOfWickets,
  };
}

export function buildBowling(balls = [], innings = 1) {
  const list = ballsForInnings(balls, innings);
  const bowlers = [...new Set(list.map((b) => b.bowler || 'Bowler'))];
  return bowlers.map((name) => {
    const s = bowlerStats(list, name);
    return {
      name: s.name,
      overs: s.overs,
      maidens: s.maidens,
      runs: s.runsConceded,
      wickets: s.wickets,
      economy: s.economy,
    };
  });
}

/**
 * Determine current striker and non-striker from ball history.
 * Wides do not swap striker or advance the over; odd runs swap striker; end of over swaps striker.
 */
export function currentBatters(balls = []) {
  if (balls.length === 0) return { striker: null, nonStriker: null };

  let striker = balls[0].batter || null;
  let nonStriker = null;
  let legalInMatch = 0;

  for (const ball of balls) {
    if (!striker) striker = ball.batter;
    else if (ball.batter !== striker && !nonStriker) nonStriker = ball.batter;
    else if (ball.batter !== striker && ball.batter !== nonStriker) striker = ball.batter;

    const extraType = ball?.extras?.type?.toLowerCase();
    const isWide = extraType === 'wide';

    if (ball.wicket) {
      const outName = ball.wicket.playerOut || striker;
      if (striker === outName) striker = null;
      else if (nonStriker === outName) nonStriker = null;
    }

    if (!isWide && (ball.runs || 0) % 2 === 1) {
      const temp = striker;
      striker = nonStriker;
      nonStriker = temp;
    }

    if (isLegal(ball)) {
      legalInMatch += 1;
      if (legalInMatch % 6 === 0) {
        const temp = striker;
        striker = nonStriker;
        nonStriker = temp;
      }
    }
  }

  return { striker, nonStriker };
}

export function partnership(balls = []) {
  let runs = 0;
  let legalAndNoBalls = 0;

  for (let i = balls.length - 1; i >= 0; i -= 1) {
    const ball = balls[i];
    if (ball?.wicket) break;
    runs += (ball?.runs || 0) + (ball?.extras?.runs || 0);
    const extraType = ball?.extras?.type?.toLowerCase();
    if (extraType !== 'wide') legalAndNoBalls += 1;
  }

  return { runs, balls: legalAndNoBalls };
}

export function boundaryCounts(balls = []) {
  let fours = 0;
  let sixes = 0;
  for (const ball of balls) {
    if (ball?.runs === 4) fours += 1;
    if (ball?.runs === 6) sixes += 1;
  }
  return { fours, sixes };
}

export function topScorer(balls = []) {
  const names = [...new Set(balls.map((b) => b.batter).filter(Boolean))];
  if (names.length === 0) return null;
  return names
    .map((name) => batterStats(balls, name))
    .sort((a, b) => b.runs - a.runs || a.ballsFaced - b.ballsFaced)[0];
}

export function bestBowler(balls = []) {
  const names = [...new Set(balls.map((b) => b.bowler).filter(Boolean))];
  if (names.length === 0) return null;
  return names
    .map((name) => bowlerStats(balls, name))
    .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];
}

export function runRateByOver(balls = [], innings = 1) {
  const list = ballsForInnings(balls, innings);
  if (list.length === 0) return [];

  const overNumbers = [...new Set(list.map((b) => b.over))].sort((a, b) => a - b);
  const points = [];
  let cumulativeRuns = 0;
  let cumulativeLegal = 0;

  for (const over of overNumbers) {
    const overBalls = list.filter((b) => b.over === over);
    const r = totalRuns(overBalls);
    cumulativeRuns += r;
    cumulativeLegal += legalBallCount(overBalls);
    points.push({
      over: over + 1,
      runs: r,
      runRate: Number(runRate(cumulativeRuns, cumulativeLegal)),
    });
  }

  return points;
}
