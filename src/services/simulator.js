import { store } from '../store/index.js';
import { settleOverPredictions } from './scoring.js';
import { wsHub } from './wsHub.js';

const DEMO_BATTERS = ['R. Sharma', 'V. Kohli', 'S. Gill', 'S. Yadav', 'H. Pandya'];
const DEMO_BOWLERS = ['P. Cummins', 'M. Starc', 'J. Hazlewood', 'A. Zampa'];

const OUTCOMES = [
  { runs: 0, isWicket: false, commentary: 'Good length delivery, defended solidly.' },
  { runs: 1, isWicket: false, commentary: 'Pushed into the gap for a quick single.' },
  { runs: 2, isWicket: false, commentary: 'Driven through cover for a couple.' },
  { runs: 4, isWicket: false, commentary: 'Cracking shot! Races away to the boundary for FOUR.' },
  { runs: 6, isWicket: false, commentary: 'Launched into the stands! Massive SIX!' },
  { runs: 0, isWicket: true, commentary: 'OUT! Clean bowled! Big breakthrough.' },
];

let demoTimer = null;

export async function ensureDemoMatch() {
  return store.upsertMatch({
    matchId: 'demo',
    title: 'India vs Australia - Demo T20',
    teams: { home: 'India', away: 'Australia' },
    status: 'live',
    currentInnings: 1,
    battingTeam: 'India',
    bowlingTeam: 'Australia',
    runs: 0,
    wickets: 0,
    overs: 0,
    ballsInCurrentOver: 0,
    target: null,
    lastSeq: 0,
  });
}

function pickRandomOutcome() {
  const roll = Math.random();
  if (roll < 0.25) return OUTCOMES[0];
  if (roll < 0.55) return OUTCOMES[1];
  if (roll < 0.7) return OUTCOMES[2];
  if (roll < 0.86) return OUTCOMES[3];
  if (roll < 0.94) return OUTCOMES[4];
  return OUTCOMES[5];
}

/**
 * Emit a single ball for a match, persist it, settle over predictions if the
 * over just finished, and broadcast the event to WebSocket subscribers.
 */
export async function emitBall(matchId, overrides = {}) {
  const match = await store.findMatchById(matchId);
  if (!match) return null;

  const outcome = {
    ...pickRandomOutcome(),
    ...overrides,
  };

  const nextSeq = match.lastSeq + 1;
  const ballInOver = match.ballsInCurrentOver + 1;
  const overNumber = match.overs; // 0-indexed current over (e.g., 0.1..0.6)

  const newRuns = match.runs + (outcome.runs || 0) + (outcome.extras || 0);
  const newWickets = match.wickets + (outcome.isWicket ? 1 : 0);

  const ball = await store.addBall({
    matchId,
    seq: nextSeq,
    innings: match.currentInnings,
    over: overNumber,
    ballInOver,
    runs: outcome.runs || 0,
    extras: outcome.extras || 0,
    extraType: outcome.extraType || null,
    isWicket: Boolean(outcome.isWicket),
    batsman: outcome.batsman || DEMO_BATTERS[nextSeq % DEMO_BATTERS.length],
    bowler: outcome.bowler || DEMO_BOWLERS[overNumber % DEMO_BOWLERS.length],
    commentary: outcome.commentary || '',
    totalRuns: newRuns,
    totalWickets: newWickets,
  });

  // Advance over counter when 6 legal balls are bowled.
  let nextOvers = overNumber;
  let nextBallsInOver = ballInOver;
  if (ballInOver >= 6) {
    nextOvers = overNumber + 1;
    nextBallsInOver = 0;
    const overTotal = await store.getOverRuns(matchId, match.currentInnings, overNumber);
    await settleOverPredictions(matchId, match.currentInnings, overNumber, overTotal);
  }

  // Loop the demo match seamlessly after 20 overs or 10 wickets while keeping seq increasing.
  let updatedState = {
    runs: newRuns,
    wickets: newWickets,
    overs: nextOvers,
    ballsInCurrentOver: nextBallsInOver,
    lastSeq: nextSeq,
  };

  if (matchId === 'demo' && (nextOvers >= 20 || newWickets >= 10)) {
    const nextInnings = match.currentInnings === 1 ? 2 : 1;
    const swapTeams = nextInnings === 2;
    updatedState = {
      currentInnings: nextInnings,
      battingTeam: swapTeams ? match.teams.away : match.teams.home,
      bowlingTeam: swapTeams ? match.teams.home : match.teams.away,
      target: swapTeams ? newRuns + 1 : null,
      runs: 0,
      wickets: 0,
      overs: 0,
      ballsInCurrentOver: 0,
      lastSeq: nextSeq,
    };
  }

  await store.updateMatch(matchId, updatedState);
  wsHub.broadcastBall(matchId, ball);
  return ball;
}

/**
 * Start the infinite demo simulator (emits 1 ball every 2.5 seconds, <= 3s).
 */
export function startDemoSimulator(intervalMs = 2500) {
  if (demoTimer) return;

  demoTimer = setInterval(() => {
    emitBall('demo').catch((err) => {
      console.error('[simulator] failed to emit demo ball:', err.message);
    });
  }, intervalMs);

  // Do not block process exit if tests or CLI scripts finish.
  if (typeof demoTimer.unref === 'function') {
    demoTimer.unref();
  }
}

export function stopDemoSimulator() {
  if (demoTimer) {
    clearInterval(demoTimer);
    demoTimer = null;
  }
}
