import { USE_MOCK } from '../config/env.js';
import { get, post } from './apiClient.js';

async function loadMock() {
  return import('../data/mockData.js');
}

export async function getHealth() {
  if (USE_MOCK) return { status: 'ok' };
  return get('/api/health');
}

export async function signup({ email, password, name }) {
  if (USE_MOCK) {
    return {
      token: 'mock-jwt-token',
      user: { id: 'mock-fan', email, name, role: 'fan' },
    };
  }
  return post('/api/auth/signup', { email, password, name });
}

export async function login({ email, password }) {
  if (USE_MOCK) {
    const role = email.toLowerCase().includes('admin') ? 'admin' : 'fan';
    return {
      token: 'mock-jwt-token',
      user: { id: `mock-${role}`, email, name: role === 'admin' ? 'Admin' : 'Test Fan', role },
    };
  }
  return post('/api/auth/login', { email, password });
}

export async function getMatches() {
  if (USE_MOCK) {
    const mock = await loadMock();
    return mock.MOCK_MATCHES;
  }
  const data = await get('/api/matches');
  return data?.matches || [];
}

export async function getBalls(matchId, since = 0) {
  if (USE_MOCK) {
    const mock = await loadMock();
    return mock.MOCK_BALLS.filter((b) => b.seq > since);
  }
  const id = encodeURIComponent(matchId);
  const s = encodeURIComponent(since);
  const data = await get(`/api/matches/${id}/balls?since=${s}`);
  return data?.balls || [];
}

export async function submitPrediction(matchId, { innings, over, bucket }) {
  if (USE_MOCK) {
    return { prediction: { matchId, innings, over, bucket, points: 0, scored: false } };
  }
  const id = encodeURIComponent(matchId);
  return post(`/api/matches/${id}/predictions`, { innings, over, bucket });
}

export async function getLeaderboard(matchId) {
  if (USE_MOCK) {
    const mock = await loadMock();
    return mock.MOCK_LEADERBOARD;
  }
  const id = encodeURIComponent(matchId);
  const data = await get(`/api/matches/${id}/leaderboard`);
  return data?.leaderboard || [];
}

export async function sendChat(matchId, text) {
  if (USE_MOCK) {
    return {
      message: {
        id: String(Date.now()),
        matchId,
        userId: 'mock-fan',
        userName: 'Test Fan',
        text,
        createdAt: new Date().toISOString(),
      },
    };
  }
  const id = encodeURIComponent(matchId);
  return post(`/api/matches/${id}/chat`, { text });
}

export async function askMatch(matchId, question) {
  if (USE_MOCK) {
    return 'Demo Match: India are 21/1 after 1.0 overs (RR 21). Top scorer: R. Sharma (11).';
  }
  const id = encodeURIComponent(matchId);
  const data = await post(`/api/matches/${id}/ask`, { question });
  return data?.answer || '';
}

export async function simulate(matchId, action = 'step') {
  if (USE_MOCK) {
    return { running: action === 'start', matchId };
  }
  const id = encodeURIComponent(matchId);
  return post(`/api/matches/${id}/simulate`, typeof action === 'string' ? { action } : action);
}
