import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ApiError, get } from '../src/services/apiClient.js';
import { mockApi, resetMockState, setMockDelay } from '../src/services/mockApi.js';
import { clearToken, getToken, setToken } from '../src/services/tokenStore.js';

describe('apiClient & mockApi', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearToken();
    resetMockState();
    setMockDelay(0);
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.unstubAllEnvs();
  });

  it('adds Authorization Bearer header when a token exists', async () => {
    setToken('jwt-123');
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ status: 'ok' }),
    }));

    const res = await get('/api/health');
    expect(res).toEqual({ status: 'ok' });
    expect(globalThis.fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer jwt-123');
  });

  it('throws ApiError with status and retryAfter on a 429 response', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 429,
      headers: new Headers({ 'Retry-After': '7' }),
      text: async () => JSON.stringify({ error: { message: 'Rate limited' } }),
    }));

    await expect(get('/api/matches/demo/chat')).rejects.toMatchObject({
      name: 'ApiError',
      status: 429,
      retryAfter: 7,
      message: 'Rate limited',
    });
  });

  it('maps a network failure to ApiError with status 0', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });

    try {
      await get('/api/health');
      expect.unreachable('Expected ApiError');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect(err.status).toBe(0);
      expect(err.message).toBe('Cannot reach the server');
    }
  });

  it('clears the stored token on a 401 response', async () => {
    setToken('expired-token');
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      headers: new Headers(),
      text: async () => JSON.stringify({ error: { message: 'Invalid token' } }),
    }));

    await expect(get('/api/auth/me')).rejects.toMatchObject({ status: 401 });
    expect(getToken()).toBeNull();
  });

  it('mockApi enforces 409 duplicate signup, 401 bad login, 409 prediction lock, 429/422 chat, 403 fan simulate, and grounded askMatch', async () => {
    await expect(
      mockApi.signup({ email: 'fan@krikbuzz.local', password: 'password123', name: 'Dup' })
    ).rejects.toMatchObject({ status: 409 });

    await expect(
      mockApi.login({ email: 'fan@krikbuzz.local', password: 'wrong' })
    ).rejects.toMatchObject({ status: 401 });

    const fanLogin = await mockApi.login({ email: 'fan@krikbuzz.local', password: 'fan12345' });
    setToken(fanLogin.token);

    // Locked over (over 0 has already started in 90-ball seed) -> 409
    await expect(
      mockApi.submitPrediction('demo', { innings: 1, over: 0, bucket: '6-10' })
    ).rejects.toMatchObject({ status: 409 });

    // Future over allowed, then duplicate -> 409
    await mockApi.submitPrediction('demo', { innings: 1, over: 99, bucket: '6-10' });
    await expect(
      mockApi.submitPrediction('demo', { innings: 1, over: 99, bucket: '0-5' })
    ).rejects.toMatchObject({ status: 409 });

    // Banned word -> 422
    await expect(mockApi.sendChat('demo', 'You are an idiot')).rejects.toMatchObject({ status: 422 });

    // 5 clean chats ok, 6th -> 429 with retryAfter
    for (let i = 0; i < 5; i += 1) {
      await mockApi.sendChat('demo', `Clean msg ${i}`);
    }
    await expect(mockApi.sendChat('demo', '6th msg')).rejects.toMatchObject({
      status: 429,
      retryAfter: expect.any(Number),
    });

    // Fan calling simulate -> 403
    await expect(mockApi.simulate('demo', 'step')).rejects.toMatchObject({ status: 403 });

    // Grounded askMatch & polite refusal
    const topAnswer = await mockApi.askMatch('demo', 'Who is the top scorer?');
    expect(topAnswer).toMatch(/Top scorer/i);
    const refusal = await mockApi.askMatch('demo', 'Who will win the World Cup?');
    expect(refusal).toMatch(/cannot answer/i);
  });
});
