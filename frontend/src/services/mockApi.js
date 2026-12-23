import { ApiError } from './apiClient.js';
import { getToken } from './tokenStore.js';
import { MATCHES } from '../data/matches.js';
import { DEMO_BALLS, makeBalls } from '../data/balls.js';
import { LEADERBOARD } from '../data/leaderboard.js';
import {
  batterStats,
  formatOvers,
  legalBallCount,
  runRate,
  totalRuns,
  wickets,
} from '../utils/cricket.js';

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
  predictions: new Set(),
  chatTimestamps: [],
  simRunning: false,
  balls: [...DEMO_BALLS],
};

export function resetMockState() {
  mockState.users = [
    { id: 'u-fan', email: 'fan@krikbuzz.local', password: 'fan12345', name: 'Demo Fan', role: 'fan' },
    { id: 'u-admin', email: 'admin@krikbuzz.local', password: 'AdminPass123', name: 'Demo Admin', role: 'admin' },
  ];
  mockState.predictions.clear();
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
    if (!user) throw new ApiError({ status: 401, message: 'Authentication required' });

    const currentOver = Math.floor(legalBallCount(mockState.balls) / 6);
    if (over <= currentOver) {
      throw new ApiError({ status: 409, message: 'Over has already started and is locked' });
    }

    const key = `${matchId}:${user.id}:${innings}:${over}`;
    if (mockState.predictions.has(key)) {
      throw new ApiError({ status: 409, message: 'You have already predicted this over' });
    }

    mockState.predictions.add(key);
    return { prediction: { matchId, userId: user.id, innings, over, bucket, points: 0, scored: false } };
  },

  async getLeaderboard() {
    await wait();
    return LEADERBOARD;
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
      return { running: mockState.simRunning, ball: next };
    }
    return { running: mockState.simRunning };
  },
};
