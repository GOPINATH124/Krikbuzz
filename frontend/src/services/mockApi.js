import { ApiError } from './apiClient.js';
import { getToken } from './tokenStore.js';
import { MATCHES } from '../data/matches.js';
import { DEMO_BALLS, makeBalls } from '../data/balls.js';
import { LEADERBOARD } from '../data/leaderboard.js';
import { PREDICTIONS_HISTORY } from '../data/predictions.js';
import {
  batterStats,
  formatOvers,
  legalBallCount,
  overRuns,
  runRate,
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
    const normalized = String(email || '').toLowerCase().trim();
    const user = mockState.users.find((u) => u.email === normalized && u.password === password);
    if (!user) {
      throw new ApiError({ status: 401, message: 'Invalid email or password' });
    }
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

  async sendChat(matchId, text) {
    await wait();
    const user = getCurrentMockUser();
    if (!user) throw new ApiError({ status: 401, message: 'Authentication required' });

    const now = Date.now();
    mockState.chatTimestamps = mockState.chatTimestamps.filter((ts) => ts > now - 10000);
    if (mockState.chatTimestamps.length >= 5) {
      const retryAfter = Math.max(1, Math.ceil((mockState.chatTimestamps[0] + 10000 - now) / 1000));
      throw new ApiError({ status: 429, message: 'Rate limit exceeded', retryAfter });
    }

    if (BANNED_REGEX.test(text)) {
      throw new ApiError({ status: 422, message: 'Message rejected by moderation' });
    }

    mockState.chatTimestamps.push(now);
    return {
      message: {
        id: `m-${now}`,
        matchId,
        userId: user.id,
        userName: user.name,
        text: String(text).trim(),
        createdAt: new Date(now).toISOString(),
      },
    };
  },

  async askMatch(_matchId, question) {
    await wait();
    const q = String(question || '').toLowerCase();
    if (/world cup|weather|who will win/.test(q)) {
      return 'I cannot answer that. I can only answer questions about this match using the live match data.';
    }

    const runs = totalRuns(mockState.balls);
    const wkts = wickets(mockState.balls);
    const legal = legalBallCount(mockState.balls);
    const rr = runRate(runs, legal);
    const sixes = mockState.balls.filter((b) => b.runs === 6).length;

    const batters = [...new Set(mockState.balls.map((b) => b.batter))];
    const top = batters
      .map((name) => batterStats(mockState.balls, name))
      .sort((a, b) => b.runs - a.runs)[0];

    if (q.includes('top scorer')) {
      return `Top scorer is ${top.name} with ${top.runs} runs.`;
    }
    if (q.includes('six')) {
      return `There have been ${sixes} sixes so far.`;
    }
    if (q.includes('run rate')) {
      return `Current run rate is ${rr}.`;
    }
    return `Score is ${runs}/${wkts} in ${formatOvers(legal)} overs (RR ${rr}), ${sixes} sixes, top scorer ${top.name} (${top.runs}).`;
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
