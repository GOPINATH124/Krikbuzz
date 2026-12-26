import { matchStore } from './matchStore.js';
import { wsHub } from '../ws/hub.js';
import { triggerAsyncCommentary } from './commentary.js';
import { scoreOverAndBroadcast } from './predictionScoring.js';
import { generateAndBroadcastInningsSummary } from './inningsSummary.js';
import { calculateRunsPerOver, calculateWickets, countLegalBalls, isLegalBall } from '../utils/scoring.js';

const HOME_BATTERS = ['R. Sharma', 'V. Kohli', 'S. Gill', 'S. Yadav', 'H. Pandya', 'R. Jadeja'];
const HOME_BOWLERS = ['J. Bumrah', 'M. Shami', 'M. Siraj', 'K. Yadav', 'R. Jadeja'];
const AWAY_BATTERS = ['T. Head', 'D. Warner', 'M. Marsh', 'S. Smith', 'G. Maxwell', 'T. David'];
const AWAY_BOWLERS = ['P. Cummins', 'M. Starc', 'J. Hazlewood', 'A. Zampa', 'M. Marsh'];
const WICKET_KINDS = ['bowled', 'caught', 'lbw', 'run out'];

// Weighted outcomes: dots (30%), 1-3 runs (40%), 4s (12%), 6s (6%), wide (4%), no-ball (3%), wicket (5%)
const WEIGHTED_OUTCOMES = [
  { weight: 30, build: () => ({ runs: 0, extras: null, wicket: null }) },
  { weight: 22, build: () => ({ runs: 1, extras: null, wicket: null }) },
  { weight: 12, build: () => ({ runs: 2, extras: null, wicket: null }) },
  { weight: 6, build: () => ({ runs: 3, extras: null, wicket: null }) },
  { weight: 12, build: () => ({ runs: 4, extras: null, wicket: null }) },
  { weight: 6, build: () => ({ runs: 6, extras: null, wicket: null }) },
  { weight: 4, build: () => ({ runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null }) },
  { weight: 3, build: () => ({ runs: 1, extras: { type: 'no-ball', runs: 1 }, wicket: null }) },
  {
    weight: 5,
    build: (batter) => ({
      runs: 0,
      extras: null,
      wicket: {
        kind: WICKET_KINDS[Math.floor(Math.random() * WICKET_KINDS.length)],
        playerOut: batter,
      },
    }),
  },
];

const TOTAL_WEIGHT = WEIGHTED_OUTCOMES.reduce((sum, item) => sum + item.weight, 0);

function pickWeightedOutcome(batter) {
  let roll = Math.random() * TOTAL_WEIGHT;
  for (const entry of WEIGHTED_OUTCOMES) {
    roll -= entry.weight;
    if (roll <= 0) return entry.build(batter);
  }
  return WEIGHTED_OUTCOMES[0].build(batter);
}

const timers = new Map();

export function isSimulatorRunning(matchId = 'demo') {
  return timers.has(matchId);
}

/**
 * Emit a single simulated ball for a match, resuming seamlessly from stored state.
 * Order: save to DB -> publish to WS hub -> trigger async commentary (unawaited).
 */
export async function emitNextBall(matchId = 'demo', overrides = {}) {
  let match = await matchStore.findMatchById(matchId);
  if (!match) return null;

  let innings = match.currentInnings || 1;
  let inningsBalls = await matchStore.getInningsBalls(matchId, innings);
  let legalBalls = countLegalBalls(inningsBalls);
  let wickets = calculateWickets(inningsBalls);

  // If current innings already ended (10 wickets or 20 overs), advance or loop.
  if (wickets >= 10 || legalBalls >= 120) {
    if (innings === 1) {
      innings = 2;
      match = await matchStore.updateMatch(matchId, { currentInnings: 2 });
    } else {
      await matchStore.clearMatchBalls(matchId);
      innings = 1;
      match = await matchStore.updateMatch(matchId, { currentInnings: 1, status: 'live' });
    }
    legalBalls = 0;
    wickets = 0;
  }

  const over = Math.floor(legalBalls / 6);
  const ballInOver = (legalBalls % 6) + 1;

  // Swap batting and bowling lineups in the 2nd innings.
  const batters = innings === 1 ? HOME_BATTERS : AWAY_BATTERS;
  const bowlers = innings === 1 ? AWAY_BOWLERS : HOME_BOWLERS;
  const batter = overrides.batter || batters[wickets % batters.length];
  const bowler = overrides.bowler || bowlers[over % bowlers.length];
  const outcome = { ...pickWeightedOutcome(batter), ...overrides };

  // 1. Save to MongoDB (atomic Counter seq).
  const ball = await matchStore.addBall(matchId, {
    innings,
    over,
    ballInOver,
    runs: outcome.runs ?? 0,
    extras: outcome.extras ?? null,
    wicket: outcome.wicket ?? null,
    batter,
    bowler,
    commentary: outcome.commentary || '',
  });

  // 2. Publish to WebSocket hub.
  wsHub.publishBall(matchId, ball);

  // 3. Trigger async commentary without awaiting on the live path.
  void triggerAsyncCommentary(matchId, ball).catch((err) => {
    console.error('[commentary] async update failed:', err.message);
  });

  // Advance innings/loop if this ball completed the innings.
  const updatedLegal = legalBalls + (isLegalBall(ball) ? 1 : 0);
  const updatedWickets = wickets + (ball.wicket ? 1 : 0);

  // Score predictions when an over completes (6 legal balls).
  if (isLegalBall(ball) && updatedLegal % 6 === 0) {
    const allInningsBalls = [...inningsBalls, ball];
    const runsByOver = calculateRunsPerOver(allInningsBalls);
    const overRuns = runsByOver[String(over)] || 0;
    await scoreOverAndBroadcast(matchId, innings, over, overRuns);
  }
  if (updatedWickets >= 10 || updatedLegal >= 120) {
    const completedBalls = [...inningsBalls, ball];
    void generateAndBroadcastInningsSummary(match, innings, completedBalls).catch((err) => {
      console.error('[summary] failed:', err.message);
    });

    if (innings === 1) {
      await matchStore.updateMatch(matchId, { currentInnings: 2 });
    } else if (matchId === 'demo') {
      await matchStore.clearMatchBalls(matchId);
      await matchStore.updateMatch(matchId, { currentInnings: 1, status: 'live' });
    } else {
      await matchStore.updateMatch(matchId, { status: 'completed' });
    }
  }

  return ball;
}

export function startSimulator(matchId = 'demo', intervalMs = 3000) {
  if (timers.has(matchId)) return false;

  const timer = setInterval(() => {
    emitNextBall(matchId).catch((err) => {
      console.error(`[simulator:${matchId}] error:`, err.message);
    });
  }, intervalMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  timers.set(matchId, timer);
  return true;
}

export function stopSimulator(matchId = 'demo') {
  const timer = timers.get(matchId);
  if (!timer) return false;
  clearInterval(timer);
  timers.delete(matchId);
  return true;
}

export function stopAllSimulators() {
  for (const [matchId, timer] of timers.entries()) {
    clearInterval(timer);
    timers.delete(matchId);
  }
}
