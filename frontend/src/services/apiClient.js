import { API_URL } from '../config/env.js';
import { clearToken, getToken } from './tokenStore.js';

export class ApiError extends Error {
  constructor({ status, message, details = null, retryAfter = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

async function safeParseJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  const token = getToken();
  const headers = { ...(options.headers || {}) };

  let body = options.body;
  if (body !== undefined) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    if (typeof body !== 'string') {
      body = JSON.stringify(body);
    }
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      body,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError({ status: 0, message: 'Request timed out' });
    }
    throw new ApiError({ status: 0, message: 'Cannot reach the server' });
  } finally {
    clearTimeout(timeoutId);
  }

  const data = await safeParseJson(response);

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearToken();
    }

    const rawRetry = response.headers?.get?.('Retry-After');
    const retryAfter = rawRetry ? Number(rawRetry) || null : null;
    const message =
      data?.error?.message ||
      data?.error ||
      data?.message ||
      `Request failed with status ${response.status}`;

    throw new ApiError({
      status: response.status,
      message: typeof message === 'string' ? message : 'Request failed',
      details: data,
      retryAfter,
    });
  }

  return data;
}

export function get(path) {
  return request(path, { method: 'GET' });
}

export function post(path, body) {
  return request(path, { method: 'POST', body });
}
