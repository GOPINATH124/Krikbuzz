import { ApiError } from './apiClient.js';
import { getToken } from './tokenStore.js';
import { MATCHES } from '../data/matches.js';
import { DEMO_BALLS, makeBalls } from '../data/balls.js';
import { LEADERBOARD } from '../data/leaderboard.js';
import { PREDICTIONS_HISTORY } from '../data/predictions.js';
import { CHAT_MESSAGES } from '../data/chat.js';
import {
  batterStats,
  bestBowler,
  boundaryCounts,
  formatOvers,
  legalBallCount,
  overRuns,
  runRate,
  topScorer,
  totalRuns,
  wickets,
} from '../utils/cricket.js';
import { BUCKETS, overStatus, scorePrediction } from '../utils/predictions.js';

let mockDelayMs = 350;
export function setMockDelay(ms) {
  mockDelayMs = ms;
}

const wait = () => new Promise((resolve) => setTimeout(resolve, mockDelayMs));

const BANNED_REGEX = /\b(idiot|stupid|abuse|hate|spam)\b/i;

const mockState = {
  users: [
    { id: 'u-fan', email: 'fan@krikbuzz.local', password: 'fan12345', name: 'Demo Fan', role: 'fan' },
    { id: 'u-admin', email: 'admin@krikbuzz.local', password: 'AdminPass123', name: 'Demo Admin', role: 'admin' },
  ],
  predictions: [],
  scoredHistory: [...PREDICTIONS_HISTORY],
  extraPointsByUser: new Map(),
  chatTimestamps: [],
  failedLogins: [],
  simRunning: false,
  balls: [...DEMO_BALLS],
};

export function resetMockState() {
  mockState.users = [
    { id: 'u-fan', email: 'fan@krikbuzz.local', password: 'fan12345', name: 'Demo Fan', role: 'fan' },
    { id: 'u-admin', email: 'admin@krikbuzz.local', password: 'AdminPass123', name: 'Demo Admin', role: 'admin' },
  ];
  mockState.predictions = [];
  mockState.scoredHistory = [...PREDICTIONS_HISTORY];
  mockState.extraPointsByUser.clear();
  mockState.chatTimestamps = [];
  mockState.failedLogins = [];
  mockState.simRunning = false;
  mockState.balls = [...DEMO_BALLS];
}

function getCurrentMockUser() {
  const token = getToken();
  if (!token) return null;
  if (token === 'mock-token-admin') return mockState.users[1];
  return mockState.users.find((u) => `mock-token-${u.id}` === token) || mockState.users[0];
}

// Score any unscored predictions whose over now has 6 legal balls.
function scoreCompletedMockOvers() {
  for (const pred of mockState.predictions) {
    if (pred.scored) continue;
    const status = overStatus(mockState.balls, pred.innings, pred.over);
    if (status === 'scored') {
      const actualRuns = overRuns(
        mockState.balls.filter((b) => (b.innings || 1) === pred.innings),
        pred.over
      );
      const pts = scorePrediction(pred.bucket, actualRuns);
      pred.scored = true;
      pred.points = pts;
      pred.actualRuns = actualRuns;
      mockState.extraPointsByUser.set(
        pred.userId,
        (mockState.extraPointsByUser.get(pred.userId) || 0) + pts
      );
      mockState.scoredHistory.unshift({
        innings: pred.innings,
        over: pred.over,
        bucket: pred.bucket,
        actualRuns,
        points: pts,
      });
    }
  }
}

export const mockApi = {
  async getHealth() {
    await wait();
    return { status: 'ok' };
  },

  async signup({ email, password, name }) {
    await wait();
    const normalized = String(email || '').toLowerCase().trim();
    if (mockState.users.some((u) => u.email === normalized)) {
      throw new ApiError({ status: 409, message: 'Email is already registered' });
    }
    const user = { id: `u-${mockState.users.length + 1}`, email: normalized, password, name, role: 'fan' };
    mockState.users.push(user);
    return {
      token: `mock-token-${user.id}`,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  },

  async login({ email, password }) {
    await wait();
    const now = Date.now();
    mockState.failedLogins = mockState.failedLogins.filter((t) => t > now - 30000);
    if (mockState.failedLogins.length >= 5) {
      const retryAfter = Math.max(1, Math.ceil((mockState.failedLogins[0] + 30000 - now) / 1000));
      throw new ApiError({ status: 429, message: 'Too many login attempts', retryAfter });
    }

    const normalized = String(email || '').toLowerCase().trim();
    const user = mockState.users.find((u) => u.email === normalized && u.password === password);
    if (!user) {
      mockState.failedLogins.push(now);
      throw new ApiError({ status: 401, message: 'Invalid email or password' });
    }
    mockState.failedLogins = [];
    return {
      token: user.role === 'admin' ? 'mock-token-admin' : `mock-token-${user.id}`,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  },

  async getMatches() {
    await wait();
    const demoRuns = totalRuns(mockState.balls);
    const demoWkts = wickets(mockState.balls);
    const demoLegal = legalBallCount(mockState.balls);
    return MATCHES.map((m) =>
      m.id === 'demo'
        ? {
            ...m,
            scoreboard: {
              runs: demoRuns,
              wickets: demoWkts,
              overs: formatOvers(demoLegal),
              runRate: runRate(demoRuns, demoLegal),
            },
          }
        : m
    );
  },

  async getBalls(matchId, since = 0) {
    await wait();
    return mockState.balls.filter((b) => b.matchId === matchId && b.seq > Number(since));
  },

  async submitPrediction(matchId, { innings, over, bucket }) {
    await wait();
    const user = getCurrentMockUser();
    if (!user) {
      throw new ApiError({ status: 401, message: 'Authentication required' });
    }
    if (!BUCKETS.includes(bucket)) {
      throw new ApiError({ status: 400, message: 'Bucket must be "0-5", "6-10", or "11+"' });
    }

    const status = overStatus(mockState.balls, innings, over);
    if (status !== 'open') {
      throw new ApiError({ status: 409, message: 'This over has already started' });
    }

    const duplicate = mockState.predictions.some(
      (p) =>
        p.matchId === matchId &&
        p.userId === user.id &&
        p.innings === innings &&
        p.over === over
    );
    if (duplicate) {
      throw new ApiError({ status: 409, message: 'You already predicted this over' });
    }

    const prediction = {
      matchId,
      userId: user.id,
      userName: user.name,
      innings,
      over,
      bucket,
      points: 0,
      scored: false,
    };
    mockState.predictions.push(prediction);
    return { prediction };
  },

  async getLeaderboard() {
    await wait();
    scoreCompletedMockOvers();

    const rows = LEADERBOARD.map((e) => ({ ...e }));
    const user = getCurrentMockUser();
    if (user && !rows.some((r) => r.userId === user.id)) {
      rows.push({
        rank: rows.length + 1,
        userId: user.id,
        name: user.name,
        points: mockState.extraPointsByUser.get(user.id) || 0,
      });
    } else if (user) {
      const entry = rows.find((r) => r.userId === user.id);
      if (entry) entry.points += mockState.extraPointsByUser.get(user.id) || 0;
    }

    rows.sort((a, b) => b.points - a.points || String(a.userId).localeCompare(String(b.userId)));

    // Assign competition ranking with consistent ties.
    return rows.map((row, idx) => ({
      rank: idx > 0 && rows[idx - 1].points === row.points ? rows[idx - 1].rank : idx + 1,
      userId: row.userId,
      name: row.name,
      points: row.points,
    }));
  },

  async getChatMessages(matchId = 'demo') {
    await wait();
    return CHAT_MESSAGES.filter((m) => m.matchId === matchId).map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.userName,
      userName: m.userName,
      text: m.text,
      createdAt: m.createdAt,
    }));
  },

  async sendChat(matchId, text) {
    await wait();
    const user = getCurrentMockUser();
    if (!user) throw new ApiError({ status: 401, message: 'Authentication required' });

    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length > 200) {
      throw new ApiError({ status: 400, message: 'Message must be between 1 and 200 characters' });
    }

    const now = Date.now();
    mockState.chatTimestamps = mockState.chatTimestamps.filter((ts) => ts > now - 10000);
    if (mockState.chatTimestamps.length >= 5) {
      const retryAfter = Math.max(1, Math.ceil((mockState.chatTimestamps[0] + 10000 - now) / 1000));
      throw new ApiError({ status: 429, message: 'Rate limit exceeded', retryAfter });
    }

    if (BANNED_REGEX.test(clean)) {
      throw new ApiError({ status: 422, message: 'Message blocked by moderation' });
    }

    mockState.chatTimestamps.push(now);
    return {
      message: {
        id: `m-${now}-${Math.random().toString(36).slice(2, 6)}`,
        matchId,
        userId: user.id,
        name: user.name,
        userName: user.name,
        text: clean,
        createdAt: new Date(now).toISOString(),
      },
    };
  },

  async askMatch(_matchId, question) {
    await wait();
    const q = String(question || '').toLowerCase();
    if (/world cup|weather|who will win|president|recipe/.test(q)) {
      return "I can only answer from this match's data, and I don't have that.";
    }

    const runs = totalRuns(mockState.balls);
    const wkts = wickets(mockState.balls);
    const legal = legalBallCount(mockState.balls);
    const overs = formatOvers(legal);
    const rr = runRate(runs, legal);
    const bounds = boundaryCounts(mockState.balls);
    const top = topScorer(mockState.balls);
    const best = bestBowler(mockState.balls);
    const lastOverNum =
      mockState.balls.length > 0 ? mockState.balls[mockState.balls.length - 1].over : 0;
    const lastOverTotal = overRuns(mockState.balls, lastOverNum);

    if (q.includes('top scorer') || q.includes('highest')) {
      return top ? `The top scorer is ${top.name} with ${top.runs} runs.` : 'No runs scored yet.';
    }
    if (q.includes('six') || q.includes('four') || q.includes('boundar')) {
      return `There have been ${bounds.sixes} sixes and ${bounds.fours} fours so far.`;
    }
    if (q.includes('run rate')) {
      return `The current run rate is ${rr}.`;
    }
    if (q.includes('most wickets') || q.includes('best bowler') || q.includes('bowler')) {
      return best
        ? `${best.name} leads the bowling with ${best.wickets} wickets for ${best.runsConceded} runs.`
        : 'No bowling figures yet.';
    }
    if (q.includes('last over')) {
      return `Over ${lastOverNum + 1} has produced ${lastOverTotal} runs.`;
    }
    if (q.includes('wicket')) {
      return `There have been ${wkts} wickets fallen so far.`;
    }
    if (q.includes('score')) {
      return `The score is ${runs}/${wkts} after ${overs} overs (run rate ${rr}).`;
    }
    return "I can only answer from this match's data, and I don't have that.";
  },

  async simulate(matchId, action = 'step') {
    await wait();
    const user = getCurrentMockUser();
    if (!user) throw new ApiError({ status: 401, message: 'Authentication required' });
    if (user.role !== 'admin') {
      throw new ApiError({ status: 403, message: 'Admin access required' });
    }

    if (action === 'start') mockState.simRunning = true;
    else if (action === 'stop') mockState.simRunning = false;
    else {
      const last = mockState.balls[mockState.balls.length - 1];
      const next = makeBalls(matchId, 1, (last?.seq || 0) + 1, legalBallCount(mockState.balls))[0];
      mockState.balls.push(next);
      scoreCompletedMockOvers();
      return { running: mockState.simRunning, ball: next };
    }
    return { running: mockState.simRunning };
  },
};
