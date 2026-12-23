import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ApiError, get } from '../src/services/apiClient.js';
import { clearToken, getToken, setToken } from '../src/services/tokenStore.js';

describe('apiClient & api.js', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearToken();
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

    const [, init] = globalThis.fetch.mock.calls[0];
    expect(init.headers.Authorization).toBe('Bearer jwt-123');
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

  it('getBalls builds /api/matches/demo/balls?since=5 when mock mode is off', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_USE_MOCK', 'false');
    vi.stubEnv('VITE_API_URL', 'http://localhost:4000');
    vi.stubEnv('VITE_WS_URL', 'ws://localhost:4000');

    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ balls: [{ seq: 6 }] }),
    }));

    const { getBalls } = await import('../src/services/api.js');
    const balls = await getBalls('demo', 5);

    expect(balls).toEqual([{ seq: 6 }]);
    expect(globalThis.fetch.mock.calls[0][0]).toBe('http://localhost:4000/api/matches/demo/balls?since=5');
  });
});
