import { USE_MOCK } from '../config/env.js';
import { get, post } from './apiClient.js';
import { mockApi } from './mockApi.js';

export async function getHealth() {
  if (USE_MOCK) return mockApi.getHealth();
  return get('/api/health');
}

export async function signup(payload) {
  if (USE_MOCK) return mockApi.signup(payload);
  return post('/api/auth/signup', payload);
}

export async function login(payload) {
  if (USE_MOCK) return mockApi.login(payload);
  return post('/api/auth/login', payload);
}

export async function getMatches() {
  if (USE_MOCK) return mockApi.getMatches();
  const data = await get('/api/matches');
  return data?.matches || [];
}

export async function getBalls(matchId, since = 0) {
  if (USE_MOCK) return mockApi.getBalls(matchId, since);
  const id = encodeURIComponent(matchId);
  const s = encodeURIComponent(since);
  const data = await get(`/api/matches/${id}/balls?since=${s}`);
  return data?.balls || [];
}

export async function submitPrediction(matchId, { innings, over, bucket }) {
  if (USE_MOCK) return mockApi.submitPrediction(matchId, { innings, over, bucket });
  const id = encodeURIComponent(matchId);
  return post(`/api/matches/${id}/predictions`, { innings, over, bucket });
}

export async function getLeaderboard(matchId) {
  if (USE_MOCK) return mockApi.getLeaderboard(matchId);
  const id = encodeURIComponent(matchId);
  const data = await get(`/api/matches/${id}/leaderboard`);
  return data?.leaderboard || [];
}

export async function getChatMessages(matchId = 'demo') {
  if (USE_MOCK) return mockApi.getChatMessages(matchId);
  const id = encodeURIComponent(matchId);
  const data = await get(`/api/matches/${id}/chat`);
  return data?.messages || [];
}

export async function sendChat(matchId, text) {
  if (USE_MOCK) return mockApi.sendChat(matchId, text);
  const id = encodeURIComponent(matchId);
  return post(`/api/matches/${id}/chat`, { text });
}

export async function askMatch(matchId, question) {
  if (USE_MOCK) return mockApi.askMatch(matchId, question);
  const id = encodeURIComponent(matchId);
  const data = await post(`/api/matches/${id}/ask`, { question });
  return data?.answer || '';
}

export async function simulate(matchId, action = 'step') {
  if (USE_MOCK) return mockApi.simulate(matchId, action);
  const id = encodeURIComponent(matchId);
  return post(`/api/matches/${id}/simulate`, typeof action === 'string' ? { action } : action);
}
