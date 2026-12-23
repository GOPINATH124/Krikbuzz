const STORAGE_KEY = 'krikbuzz_token';

// In-memory fallback when localStorage is blocked (e.g. private browsing).
let memoryToken = null;
const listeners = new Set();

function notify() {
  for (const listener of listeners) {
    listener(getToken());
  }
}

export function getToken() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setToken(token) {
  memoryToken = token || null;
  try {
    if (token) {
      window.localStorage.setItem(STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors and keep memoryToken.
  }
  notify();
}

export function clearToken() {
  memoryToken = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
  notify();
}

export function subscribe(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}
