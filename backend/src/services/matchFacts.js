import { computeScoreboard, formatOvers, isLegalBall } from '../utils/scoring.js';

/**
 * Compute deterministic match facts from stored match & ball documents.
 */
export function computeMatchFacts(match, balls = []) {
  const innings = match.currentInnings || 1;
  const inningsBalls = balls.filter((b) => b.innings === innings);
  const scoreboard = computeScoreboard(inningsBalls, innings);

  const batterRuns = new Map();
  const bowlerStats = new Map();
  let sixes = 0;
  let fours = 0;

  for (const ball of inningsBalls) {
    if (ball.runs === 6) sixes += 1;
    if (ball.runs === 4) fours += 1;

    // Batter runs exclude extras (wides/byes/leg-byes).
    const batter = ball.batter || 'Batter';
    batterRuns.set(batter, (batterRuns.get(batter) || 0) + (ball.runs || 0));

    const bowler = ball.bowler || 'Bowler';
    const fig = bowlerStats.get(bowler) || { bowler, legalBalls: 0, runs: 0, wickets: 0 };
    if (isLegalBall(ball)) fig.legalBalls += 1;
    fig.runs += (ball.runs || 0) + (ball.extras?.runs || 0);
    if (ball.wicket) fig.wickets += 1;
    bowlerStats.set(bowler, fig);
  }

  let topScorer = null;
  for (const [batter, runs] of batterRuns.entries()) {
    if (!topScorer || runs > topScorer.runs) {
      topScorer = { batter, runs };
    }
  }

  const batterFigures = [...batterRuns.entries()]
    .map(([batter, runs]) => ({ batter, runs }))
    .sort((a, b) => b.runs - a.runs);

  const bowlerFigures = [...bowlerStats.values()].map((f) => ({
    bowler: f.bowler,
    overs: formatOvers(f.legalBalls),
    runs: f.runs,
    wickets: f.wickets,
  }));

  return {
    matchId: match._id,
    title: match.title,
    teams: match.teams,
    status: match.status,
    innings,
    currentScore: `${scoreboard.runs}/${scoreboard.wickets} (${scoreboard.overs} overs)`,
    runs: scoreboard.runs,
    wickets: scoreboard.wickets,
    overs: scoreboard.overs,
    runRate: scoreboard.runRate,
    sixes,
    fours,
    topScorer,
    batterFigures,
    bowlerFigures,
  };
}

export function isOutOfScopeQuestion(question) {
  const q = question.toLowerCase();
  const outOfScopePatterns = [
    /who will win/,
    /world cup/,
    /ipl winner/,
    /predict the winner/,
    /weather/,
    /stock price/,
    /president/,
    /prime minister/,
    /recipe/,
  ];
  return outOfScopePatterns.some((re) => re.test(q));
}

export function buildDeterministicAnswer(facts, question = '') {
  const q = question.toLowerCase();

  // Check if the question mentions a specific batter or bowler by surname/name.
  const matchedBatter = (facts.batterFigures || []).find((b) => {
    const parts = b.batter.toLowerCase().split(/[\s.]+/).filter((p) => p.length >= 3);
    return parts.some((part) => q.includes(part));
  });
  if (matchedBatter) {
    return `Yes, ${matchedBatter.batter} is playing in innings ${facts.innings} and has scored ${matchedBatter.runs} runs.`;
  }

  const matchedBowler = (facts.bowlerFigures || []).find((b) => {
    const parts = b.bowler.toLowerCase().split(/[\s.]+/).filter((p) => p.length >= 3);
    return parts.some((part) => q.includes(part));
  });
  if (matchedBowler) {
    return `Yes, ${matchedBowler.bowler} is playing in innings ${facts.innings} with figures of ${matchedBowler.wickets}/${matchedBowler.runs} (${matchedBowler.overs} ov).`;
  }

  if (q.includes('target')) {
    return facts.innings === 1
      ? `The target has not been set yet because innings 1 is still in progress (${facts.currentScore}).`
      : `Innings ${facts.innings} is in progress at ${facts.currentScore}.`;
  }
  if (q.includes('top scorer') || q.includes('highest')) {
    return facts.topScorer
      ? `The top scorer is ${facts.topScorer.batter} with ${facts.topScorer.runs} runs.`
      : 'No batters have scored runs yet.';
  }
  if (q.includes('six')) {
    return `There have been ${facts.sixes} sixes in innings ${facts.innings}.`;
  }
  if (q.includes('four')) {
    return `There have been ${facts.fours} fours in innings ${facts.innings}.`;
  }
  if (q.includes('wicket')) {
    return `There have been ${facts.wickets} wickets fallen in innings ${facts.innings} (${facts.currentScore}).`;
  }
  if (q.includes('run rate')) {
    return `The current run rate is ${facts.runRate}.`;
  }
  if (q.includes('bowler') || q.includes('figure')) {
    if (facts.bowlerFigures.length === 0) return 'No bowling figures recorded yet.';
    const summary = facts.bowlerFigures
      .map((b) => `${b.bowler}: ${b.wickets}/${b.runs} (${b.overs} ov)`)
      .join(', ');
    return `Bowler figures: ${summary}.`;
  }
  if (q.includes('score') || q.includes('total')) {
    return `${facts.teams.home} vs ${facts.teams.away}: currently ${facts.currentScore} with a run rate of ${facts.runRate}.`;
  }

  const topNote = facts.topScorer
    ? ` Top scorer: ${facts.topScorer.batter} (${facts.topScorer.runs}).`
    : '';
  return `${facts.title}: ${facts.currentScore}, run rate ${facts.runRate}, sixes ${facts.sixes}.${topNote}`;
}

/**
 * Verify every number appearing in the LLM answer also appears in the supplied facts.
 */
export function areNumbersGrounded(answer, facts) {
  const factsText = JSON.stringify(facts);
  const factNumbers = new Set(
    (factsText.match(/\d+(?:\.\d+)?/g) || []).map((n) => String(Number(n)))
  );
  const answerNumbers = answer.match(/\d+(?:\.\d+)?/g) || [];
  return answerNumbers.every((n) => factNumbers.has(String(Number(n))));
}
